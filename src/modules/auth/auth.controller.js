import * as authService from "./auth.service.js";
import { success, created, error } from "../../lib/response.js";

// POST /api/v1/auth/login
export const login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    return success(res, result, "Login berhasil");
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/refresh
export const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refreshAccessToken(refreshToken);
    return success(res, result, "Token berhasil diperbarui");
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/logout
export const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    await authService.logout(refreshToken);
    return success(res, null, "Logout berhasil");
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/logout-all
export const logoutAll = async (req, res, next) => {
  try {
    await authService.logoutAllDevices(req.user.id);
    return success(res, null, "Logout dari semua perangkat berhasil");
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/auth/profile
export const getProfile = async (req, res, next) => {
  try {
    const user = await authService.getProfile(req.user.id);
    return success(res, user, "Profil berhasil diambil");
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/change-pin
export const changePin = async (req, res, next) => {
  try {
    await authService.changePin(req.user.id, req.body.pin);
    return success(res, null, "PIN berhasil diubah");
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/verify-pin
export const verifyPin = async (req, res, next) => {
  try {
    await authService.verifyPin(req.user.id, req.body.pin);
    return success(res, null, "PIN valid");
  } catch (err) {
    next(err);
  }
};
