import * as userService from "./user.service.js";
import { success, created, paginate } from "../../lib/response.js";

export const getAllUsers = async (req, res, next) => {
  try {
    const { data, meta } = await userService.getAllUsers(req.query);
    return paginate(res, data, meta, "Users berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const data = await userService.getUserById(req.params.id);
    return success(res, data, "User berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const data = await userService.createUser(req.body);
    return created(res, data, "User berhasil dibuat");
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const data = await userService.updateUser(
      req.params.id,
      req.body,
      req.user,
    );
    return success(res, data, "User berhasil diupdate");
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const result = await userService.deleteUser(req.params.id, req.user.id);
    return success(res, null, result.message);
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    await userService.changePassword(
      req.user.id,
      req.body.currentPassword,
      req.body.newPassword,
    );
    return success(res, null, "Password berhasil diubah, silakan login ulang");
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    await userService.resetPassword(req.params.id, req.body.newPassword);
    return success(res, null, "Password berhasil di-reset");
  } catch (err) {
    next(err);
  }
};
