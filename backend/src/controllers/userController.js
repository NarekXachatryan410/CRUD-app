const { userService, ServiceError } = require("../services/userService");
const { errorResponse, successResponse } = require("../utils/responses");

function sendError(res, error) {
  if (error instanceof ServiceError) {
    return errorResponse(res, error.message, error.statusCode);
  }
  return errorResponse(res, "An unexpected server error occurred.", 500);
}

class UserController {
  async signup(req, res) {
    try {
      const user = await userService.createUser(req.body || {});
      return successResponse(res, "User created.", user, 201);
    } catch (error) {
      return sendError(res, error);
    }
  }

  async getAllUsers(req, res) {
    try {
      const users = await userService.listUsers();
      return successResponse(res, "Users retrieved.", users);
    } catch (error) {
      return sendError(res, error);
    }
  }

  async getUserById(req, res) {
    try {
      const user = await userService.getUser(req.params.id);
      return successResponse(res, "User retrieved.", user);
    } catch (error) {
      return sendError(res, error);
    }
  }

  async updateUser(req, res) {
    try {
      const user = await userService.updateUser(req.params.id, req.body || {});
      return successResponse(res, "User updated.", user);
    } catch (error) {
      return sendError(res, error);
    }
  }

  async deleteUser(req, res) {
    try {
      await userService.deleteUser(req.params.id);
      return successResponse(res, "User deleted.");
    } catch (error) {
      return sendError(res, error);
    }
  }

  async login(req, res) {
    try {
      const user = await userService.login(req.body || {});
      return successResponse(res, "Login successful.", user);
    } catch (error) {
      return sendError(res, error);
    }
  }
}

module.exports = new UserController();
