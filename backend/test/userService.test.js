const test = require("node:test");
const assert = require("node:assert/strict");
const { compare } = require("bcrypt");

const servicePath = require.resolve("../src/services/userService");
const userModelPath = require.resolve("../src/models/userModel");
const mongoUserModelPath = require.resolve("../src/models/mongoUserModel");

async function withModelMocks(userModel, mongoUserModel, callback) {
  const cachedModules = new Map([
    [servicePath, require.cache[servicePath]],
    [userModelPath, require.cache[userModelPath]],
    [mongoUserModelPath, require.cache[mongoUserModelPath]],
  ]);
  const mockModule = (filename, exports) => ({
    id: filename,
    filename,
    loaded: true,
    exports,
  });

  require.cache[userModelPath] = mockModule(userModelPath, userModel);
  require.cache[mongoUserModelPath] = mockModule(mongoUserModelPath, mongoUserModel);
  delete require.cache[servicePath];

  try {
    return await callback(require(servicePath));
  } finally {
    for (const [filename, cachedModule] of cachedModules) {
      if (cachedModule) require.cache[filename] = cachedModule;
      else delete require.cache[filename];
    }
  }
}

test("createUser writes the same hashed user to PostgreSQL and MongoDB", async () => {
  let postgresRecord;
  let mongoRecord;
  const userModel = {
    async create(record) {
      postgresRecord = record;
      const { password, ...user } = record;
      return user;
    },
  };
  const mongoUserModel = {
    async save(record) {
      mongoRecord = record;
    },
  };

  await withModelMocks(userModel, mongoUserModel, async ({ userService }) => {
    const user = await userService.createUser({
      username: " Alice ",
      email: "ALICE@example.com",
      password: "password123",
    });

    assert.equal(user.username, "Alice");
    assert.equal(user.email, "alice@example.com");
    assert.equal(mongoRecord.id, postgresRecord.id);
    assert.equal(mongoRecord.email, postgresRecord.email);
    assert.notEqual(mongoRecord.password, "password123");
    assert.equal(await compare("password123", mongoRecord.password), true);
  });
});

test("createUser rolls back PostgreSQL when MongoDB persistence fails", async () => {
  let deletedId;
  const userModel = {
    async create({ id, username, email }) {
      return { id, username, email };
    },
    async deleteById(id) {
      deletedId = id;
      return true;
    },
  };
  const mongoUserModel = {
    async save() {
      throw new Error("MongoDB unavailable");
    },
  };

  await withModelMocks(userModel, mongoUserModel, async ({ userService, ServiceError }) => {
    await assert.rejects(
      userService.createUser({
        username: "Alice",
        email: "alice@example.com",
        password: "password123",
      }),
      (error) => error instanceof ServiceError && error.statusCode === 503,
    );
    assert.ok(deletedId);
  });
});

test("updateUser and deleteUser keep MongoDB aligned with PostgreSQL", async () => {
  const previous = {
    id: "user-1",
    username: "Alice",
    email: "alice@example.com",
    password: "stored-hash",
  };
  let savedMongoUser;
  let mongoDeletedId;
  let postgresDeletedId;
  const userModel = {
    async findByIdWithPassword() {
      return previous;
    },
    async updateById(id, profile) {
      return { id, ...profile };
    },
    async deleteById(id) {
      postgresDeletedId = id;
      return true;
    },
  };
  const mongoUserModel = {
    async save(user) {
      savedMongoUser = user;
    },
    async deleteById(id) {
      mongoDeletedId = id;
      return true;
    },
  };

  await withModelMocks(userModel, mongoUserModel, async ({ userService }) => {
    await userService.updateUser("user-1", {
      username: "Alice Smith",
      email: "alice.smith@example.com",
    });
    assert.deepEqual(savedMongoUser, {
      ...previous,
      username: "Alice Smith",
      email: "alice.smith@example.com",
    });

    await userService.deleteUser("user-1");
    assert.equal(mongoDeletedId, "user-1");
    assert.equal(postgresDeletedId, "user-1");
  });
});
