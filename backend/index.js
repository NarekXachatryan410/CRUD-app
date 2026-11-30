const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const { initializeDatabase, pool } = require("./src/db");
const { userRouter } = require("./src/routes/routes");
const app = express()

app.use(express.json())
app.use(express.urlencoded())
app.use('/users', userRouter)

const PORT = process.env.PORT || 4000;

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => console.log(`The app runs on: http://localhost:${PORT}`));
  })
  .catch(async (error) => {
    console.error("Could not connect to or initialize PostgreSQL.", error.message);
    await pool.end();
    process.exitCode = 1;
  });
