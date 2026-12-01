const { randomUUID } = require("node:crypto");
const { compare, hash } = require("bcrypt");
const userModel = require("../models/userModel");
const mongoUserModel = require("../models/mongoUserModel");

class ServiceError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
  }
}

function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateProfile(username, email) {
  const normalizedUsername = typeof username === "string" ? username.trim() : "";
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedUsername || normalizedUsername.length > 50 || !isValidEmail(normalizedEmail)) {
    throw new ServiceError("Provide a username (up to 50 characters) and a valid email.");
  }

  return { username: normalizedUsername, email: normalizedEmail };
}

function mapDatabaseError(error) {
  if (error.code === "23505") {
    throw new ServiceError("Email already exists.", 409);
  }
  throw error;
}

class UserService {
  async createUser({ username, email, password }) {
    const profile = validateProfile(username, email);
    if (typeof password !== "string" || password.length < 8) {
      throw new ServiceError("Password must be at least 8 characters.");
    }

    const passwordHash = await hash(password, 10);
    const record = {
      id: randomUUID(),
      ...profile,
      password: passwordHash,
    };

    let user;
    try {
      user = await userModel.create(record);
    } catch (error) {
      mapDatabaseError(error);
    }

    try {
      await mongoUserModel.save(record);
      return user;
    } catch {
      try {
        await userModel.deleteById(record.id);
      } catch (rollbackError) {
        console.error("Could not roll back PostgreSQL user after MongoDB sync failed.", rollbackError.message);
      }
      throw new ServiceError("Could not save the user to MongoDB. Please try again.", 503);
    }
  }

  async syncExistingUsersToMongo() {
    const users = await userModel.findAllWithPasswords();
    for (const user of users) {
      await mongoUserModel.save(user);
    }
  }

  async listUsers() {
    return userModel.findAll();
  }

  async getUser(id) {
    if (!id) throw new ServiceError("User ID is required.");
    const user = await userModel.findById(id);
    if (!user) throw new ServiceError("User not found.", 404);
    return user;
  }

  async updateUser(id, { username, email } = {}) {
    if (!id) throw new ServiceError("User ID is required.");
    const profile = validateProfile(username, email);
    const previous = await userModel.findByIdWithPassword(id);
    if (!previous) throw new ServiceError("User not found.", 404);

    let updated;
    try {
      updated = await userModel.updateById(id, profile);
    } catch (error) {
      mapDatabaseError(error);
    }
    if (!updated) throw new ServiceError("User not found.", 404);

    try {
      await mongoUserModel.save({ ...previous, ...profile });
      return updated;
    } catch {
      try {
        await userModel.updateById(id, { username: previous.username, email: previous.email });
      } catch (rollbackError) {
        console.error("Could not roll back PostgreSQL user after MongoDB sync failed.", rollbackError.message);
      }
      throw new ServiceError("Could not update the user in MongoDB. Please try again.", 503);
    }
  }

  async deleteUser(id) {
    if (!id) throw new ServiceError("User ID is required.");
    const previous = await userModel.findByIdWithPassword(id);
    if (!previous) throw new ServiceError("User not found.", 404);

    try {
      await mongoUserModel.deleteById(id);
    } catch {
      throw new ServiceError("Could not delete the user from MongoDB. Please try again.", 503);
    }

    try {
      const deleted = await userModel.deleteById(id);
      if (!deleted) throw new Error("User disappeared before deletion.");
    } catch {
      try {
        await mongoUserModel.save(previous);
      } catch (rollbackError) {
        console.error("Could not restore MongoDB user after PostgreSQL delete failed.", rollbackError.message);
      }
      throw new ServiceError("Could not delete the user from PostgreSQL. Please try again.", 503);
    }
  }

  async login({ email, password } = {}) {
    const normalizedEmail = normalizeEmail(email);
    if (!isValidEmail(normalizedEmail) || typeof password !== "string" || !password) {
      throw new ServiceError("Provide a valid email and password.");
    }

    const user = await userModel.findByEmail(normalizedEmail);
    if (!user || typeof user.password !== "string" || !(await compare(password, user.password))) {
      throw new ServiceError("Invalid email or password.", 401);
    }

    const { password: passwordHash, ...publicUser } = user;
    return publicUser;
  }
}

module.exports = { userService: new UserService(), ServiceError };
