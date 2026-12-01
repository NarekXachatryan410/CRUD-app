const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const { initializeDatabase, pool } = require("./src/db");
const { initializeMongo, closeMongo } = require("./src/mongo");
const { userService } = require("./src/services/userService");
const { userRouter } = require("./src/routes/routes");
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use("/users", userRouter);

const PORT = process.env.PORT || 4000;

async function startServer() {
  try {
    const initializationResults = await Promise.allSettled([
      initializeDatabase(),
      initializeMongo(),
    ]);
    const initializationError = initializationResults.find(
      (result) => result.status === "rejected",
    );
    if (initializationError) throw initializationError.reason;

    await userService.syncExistingUsersToMongo();
    app.listen(PORT, () => console.log(`The app runs on: http://localhost:${PORT}`));
  } catch (error) {
    console.error("Could not initialize PostgreSQL and MongoDB.", error.name || "DatabaseError");
    await Promise.allSettled([pool.end(), closeMongo()]);
    process.exitCode = 1;
  }
}

startServer();
