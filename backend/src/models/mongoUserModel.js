const { getUsersCollection } = require("../mongo");

class MongoUserModel {
  async save(user) {
    const { _id, ...document } = user;
    await getUsersCollection().replaceOne({ id: document.id }, document, { upsert: true });
    const { password, ...publicUser } = document;
    return publicUser;
  }

  async deleteById(id) {
    const result = await getUsersCollection().deleteOne({ id });
    return result.deletedCount > 0;
  }
}

module.exports = new MongoUserModel();
