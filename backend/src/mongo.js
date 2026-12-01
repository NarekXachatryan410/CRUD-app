const { MongoClient } = require("mongodb");

let client;
let usersCollection;

async function initializeMongo() {
  const uri = process.env.MONGO_URL;
  if (!uri) throw new Error("MONGO_URL is not configured.");

  client = new MongoClient(uri);
  await client.connect();

  const database = client.db(process.env.MONGO_DB_NAME || undefined);
  usersCollection = database.collection("users");
  await usersCollection.createIndex({ id: 1 }, { unique: true });
  await usersCollection.createIndex({ email: 1 }, { unique: true });
}

function getUsersCollection() {
  if (!usersCollection) throw new Error("MongoDB has not been initialized.");
  return usersCollection;
}

async function closeMongo() {
  usersCollection = undefined;
  if (client) {
    await client.close();
    client = undefined;
  }
}

module.exports = { initializeMongo, getUsersCollection, closeMongo };
