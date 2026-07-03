import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../../lib/prisma.js";
import { jwtConfig } from "../../config/jwt.config.js";
import logger from "../../lib/logger.js";

// ─── Generate token pair ───────────────────────────────────────────────────
const generateTokens = (user) => {
  const payload = {
    id: user.id,
    username: user.username,
    role: user.role,
    branchId: user.branchId,
  };

  const accessToken = jwt.sign(payload, jwtConfig.secret, {
    expiresIn: jwtConfig.expiresIn,
  });

  const refreshToken = jwt.sign({ id: user.id }, jwtConfig.refreshSecret, {
    expiresIn: jwtConfig.refreshExpiresIn,
  });

  return { accessToken, refreshToken };
};

// ─── Login ─────────────────────────────────────────────────────────────────
export const login = async ({ username, password }) => {
  // Cari user by username
  const user = await prisma.user.findUnique({
    where: { username },
    include: { branch: { select: { id: true, name: true } } },
  });

  if (!user) {
    const err = new Error("Username atau password salah");
    err.statusCode = 401;
    throw err;
  }

  if (!user.isActive) {
    const err = new Error("Akun tidak aktif, hubungi admin");
    err.statusCode = 403;
    throw err;
  }

  // Verifikasi password
  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    const err = new Error("Username atau password salah");
    err.statusCode = 401;
    throw err;
  }

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user);

  // Hitung expiry refresh token
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  // Simpan refresh token ke DB
  await prisma.refreshToken.create({
    data: {
      token: refreshToken,
      userId: user.id,
      expiresAt,
    },
  });

  logger.info(`User login: ${user.username} (${user.role})`);

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      username: user.username,
      role: user.role,
      branch: user.branch,
    },
  };
};

// ─── Refresh Token ─────────────────────────────────────────────────────────
export const refreshAccessToken = async (refreshToken) => {
  // Verifikasi refresh token signature
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, jwtConfig.refreshSecret);
  } catch {
    const err = new Error("Refresh token tidak valid atau sudah expired");
    err.statusCode = 401;
    throw err;
  }

  // Cek token ada di DB dan belum expired
  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
    include: {
      user: {
        include: { branch: { select: { id: true, name: true } } },
      },
    },
  });

  if (!storedToken) {
    const err = new Error("Refresh token tidak ditemukan");
    err.statusCode = 401;
    throw err;
  }

  if (storedToken.expiresAt < new Date()) {
    // Hapus token expired
    await prisma.refreshToken.delete({ where: { token: refreshToken } });
    const err = new Error("Refresh token sudah expired, silakan login ulang");
    err.statusCode = 401;
    throw err;
  }

  if (!storedToken.user.isActive) {
    const err = new Error("Akun tidak aktif");
    err.statusCode = 403;
    throw err;
  }

  // Generate access token baru
  const { accessToken, refreshToken: newRefreshToken } = generateTokens(
    storedToken.user,
  );

  // Rotate refresh token (hapus lama, simpan baru)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  await prisma.refreshToken.delete({ where: { token: refreshToken } });
  await prisma.refreshToken.create({
    data: {
      token: newRefreshToken,
      userId: storedToken.user.id,
      expiresAt,
    },
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
};

// ─── Logout ────────────────────────────────────────────────────────────────
export const logout = async (refreshToken) => {
  if (!refreshToken) return;

  await prisma.refreshToken.deleteMany({
    where: { token: refreshToken },
  });

  logger.info("User logout");
};

// ─── Logout All Devices ────────────────────────────────────────────────────
export const logoutAllDevices = async (userId) => {
  await prisma.refreshToken.deleteMany({
    where: { userId },
  });

  logger.info(`Logout all devices: userId ${userId}`);
};

// ─── Get Profile ───────────────────────────────────────────────────────────
export const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      branch: {
        select: { id: true, name: true, address: true },
      },
    },
  });

  if (!user) {
    const err = new Error("User tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  return user;
};

// ─── Change PIN ────────────────────────────────────────────────────────────
export const changePin = async (userId, pin) => {
  const pinHash = await bcrypt.hash(pin, 12);

  await prisma.user.update({
    where: { id: userId },
    data: { pinHash },
  });

  logger.info(`PIN updated: userId ${userId}`);
};

// ─── Verify PIN ────────────────────────────────────────────────────────────
export const verifyPin = async (userId, pin) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { pinHash: true },
  });

  if (!user?.pinHash) {
    const err = new Error("PIN belum diset, silakan set PIN terlebih dahulu");
    err.statusCode = 400;
    throw err;
  }

  const isValid = await bcrypt.compare(pin, user.pinHash);
  if (!isValid) {
    const err = new Error("PIN salah");
    err.statusCode = 401;
    throw err;
  }

  return true;
};
