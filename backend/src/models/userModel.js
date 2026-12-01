const { pool } = require("../db");

class UserModel {
  async create({ id, username, email, password }) {
    const { rows } = await pool.query(
      `INSERT INTO users (id, username, email, password)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email`,
      [id, username, email, password],
    );
    return rows[0];
  }

  async findAll() {
    const { rows } = await pool.query(
      "SELECT id, username, email FROM users ORDER BY username, id",
    );
    return rows;
  }

  async findAllWithPasswords() {
    const { rows } = await pool.query(
      "SELECT id, username, email, password FROM users ORDER BY username, id",
    );
    return rows;
  }

  async findById(id) {
    const { rows } = await pool.query(
      "SELECT id, username, email FROM users WHERE id::text = $1",
      [id],
    );
    return rows[0] || null;
  }

  async findByIdWithPassword(id) {
    const { rows } = await pool.query(
      "SELECT id, username, email, password FROM users WHERE id::text = $1",
      [id],
    );
    return rows[0] || null;
  }

  async findByEmail(email) {
    const { rows } = await pool.query(
      "SELECT id, username, email, password FROM users WHERE email = $1",
      [email],
    );
    return rows[0] || null;
  }

  async updateById(id, { username, email }) {
    const { rows } = await pool.query(
      `UPDATE users
       SET username = $1, email = $2
       WHERE id::text = $3
       RETURNING id, username, email`,
      [username, email, id],
    );
    return rows[0] || null;
  }

  async deleteById(id) {
    const result = await pool.query("DELETE FROM users WHERE id::text = $1", [id]);
    return result.rowCount > 0;
  }
}

module.exports = new UserModel();
