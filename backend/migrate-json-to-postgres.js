const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { readFile } = require("node:fs/promises");
const { pool, initializeDatabase } = require("./src/db");

async function migrate() {
  await initializeDatabase();
  const contents = await readFile(path.join(__dirname, "data.json"), "utf8");
  const users = JSON.parse(contents);
  if (!Array.isArray(users)) throw new Error("data.json must contain an array of users.");

  let imported = 0;
  for (const user of users) {
    if (!user.id || !user.username || !user.email || !user.password) {
      throw new Error("Each user must have an id, username, email, and password hash.");
    }
    const result = await pool.query(
      `INSERT INTO users (id, username, email, password)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT DO NOTHING`,
      [user.id, user.username, user.email.trim().toLowerCase(), user.password],
    );
    imported += result.rowCount;
  }

  console.log(`Imported ${imported} user(s). Existing rows were left unchanged.`);
}

migrate()
  .catch((error) => {
    console.error("Could not migrate data.json:", error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
