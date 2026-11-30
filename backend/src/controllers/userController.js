const { randomUUID } = require("node:crypto");
const { compare, hash } = require("bcrypt");
const { errorResponse, successResponse } = require("../utils/responses");
const { pool } = require("../db");

function serverError(res) {
  return errorResponse(res, "An unexpected server error occurred.", 500);
}

class UserController {
  async signup(req, res) {
    const { username, email, password } = req.body || {};
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (
      typeof username !== "string" ||
      !username.trim() ||
      username.trim().length > 50 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return errorResponse(res, "Provide a username (up to 50 characters), valid email, and password of at least 8 characters.");
    }

    try {
      const user = {
        id: randomUUID(),
        username: username.trim(),
        email: normalizedEmail,
        password: await hash(password, 10),
      };
      const { rows } = await pool.query(
        "INSERT INTO users (id, username, email, password) VALUES ($1, $2, $3, $4) RETURNING id, username, email",
        [user.id, user.username, user.email, user.password],
      );
      return successResponse(res, "User created.", rows[0], 201);
    } catch (error) {
      if (error.code === "23505") return errorResponse(res, "Email already exists.", 409);
      return serverError(res);
    }
  }

  async getAllUsers(req, res) {
    try {
      const { rows } = await pool.query("SELECT id, username, email FROM users ORDER BY username, id");
      return successResponse(res, "Users retrieved.", rows);
    } catch {
      return serverError(res);
    }
  }

  async getUserById(req, res) {
    const { id } = req.params;
    if (!id) return errorResponse(res, "User ID is required.");

    try {
      const { rows } = await pool.query("SELECT id, username, email FROM users WHERE id::text = $1", [id]);
      const user = rows[0];
      if (!user) return errorResponse(res, "User not found.", 404);

      return successResponse(res, "User retrieved.", user);
    } catch {
      return serverError(res);
    }
  }

  async updateUser(req, res) {
    const { id } = req.params;
    const { username, email } = req.body || {};
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (
      typeof username !== "string" ||
      !username.trim() ||
      username.trim().length > 50 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return errorResponse(res, "Provide a username (up to 50 characters) and a valid email.");
    }

    try {
      const { rows } = await pool.query(
        "UPDATE users SET username = $1, email = $2 WHERE id::text = $3 RETURNING id, username, email",
        [username.trim(), normalizedEmail, id],
      );
      if (!rows[0]) return errorResponse(res, "User not found.", 404);
      return successResponse(res, "User updated.", rows[0]);
    } catch (error) {
      if (error.code === "23505") return errorResponse(res, "Email already exists.", 409);
      return serverError(res);
    }
  }

  async getUsers() {
    const { rows } = await pool.query("SELECT id, username, email, password FROM users ORDER BY username, id");
    return rows;
  }

  async deleteUser(req, res) {
    const { id } = req.params;
    if (!id) return errorResponse(res, "User ID is required.");

    try {
      const result = await pool.query("DELETE FROM users WHERE id::text = $1", [id]);
      if (result.rowCount === 0) return errorResponse(res, "User not found.", 404);
      return successResponse(res, "User deleted.");
    } catch {
      return serverError(res);
    }
  }

  async login(req, res) {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || !password) {
      return errorResponse(res, "Provide an email and password.");
    }

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const { rows } = await pool.query("SELECT id, username, email, password FROM users WHERE email = $1", [normalizedEmail]);
      const user = rows[0];
      if (!user || typeof user.password !== "string" || !(await compare(password, user.password))) {
        return errorResponse(res, "Invalid email or password.", 401);
      }

      return successResponse(res, "Login successful.", { id: user.id, username: user.username, email: user.email });
    } catch {
      return serverError(res);
    }
  }
}

module.exports = new UserController();
