const { randomUUID } = require("node:crypto");
const { compare, hash } = require("bcrypt");
const userModel = require("../models/userModel");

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
    try {
      return await userModel.create({
        id: randomUUID(),
        ...profile,
        password: passwordHash,
      });
    } catch (error) {
      mapDatabaseError(error);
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
    try {
      const user = await userModel.updateById(id, profile);
      if (!user) throw new ServiceError("User not found.", 404);
      return user;
    } catch (error) {
      mapDatabaseError(error);
    }
  }

  async deleteUser(id) {
    if (!id) throw new ServiceError("User ID is required.");
    const deleted = await userModel.deleteById(id);
    if (!deleted) throw new ServiceError("User not found.", 404);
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
