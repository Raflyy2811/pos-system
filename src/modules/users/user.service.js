import bcrypt from "bcryptjs";
import prisma from "../../lib/prisma.js";
import { getPagination } from "../../utils/pagination.js";
import logger from "../../lib/logger.js";

// ─── Get All Users ─────────────────────────────────────────────────────────
export const getAllUsers = async (query = {}) => {
  const { q, role, isActive, branchId, page = 1, limit = 20 } = query;
  const { skip } = getPagination({ page, limit });

  const where = {
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { username: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(role && { role }),
    ...(branchId && { branchId }),
    ...(isActive !== undefined && {
      isActive: isActive === "true" || isActive === true,
    }),
  };

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        branch: { select: { id: true, name: true } },
      },
      orderBy: { name: "asc" },
      skip: Number(skip),
      take: Number(limit),
    }),
    prisma.user.count({ where }),
  ]);

  return { data, meta: { total, page: Number(page), limit: Number(limit) } };
};

// ─── Get User By ID ────────────────────────────────────────────────────────
export const getUserById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      branch: { select: { id: true, name: true } },
      _count: { select: { transactions: true } },
    },
  });

  if (!user) {
    const err = new Error("User tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  return {
    ...user,
    transactionCount: user._count.transactions,
    _count: undefined,
  };
};

// ─── Create User ───────────────────────────────────────────────────────────
export const createUser = async (data) => {
  // Cek username duplikat
  const existingUsername = await prisma.user.findUnique({
    where: { username: data.username },
  });
  if (existingUsername) {
    const err = new Error(`Username "${data.username}" sudah digunakan`);
    err.statusCode = 409;
    throw err;
  }

  // Cek email duplikat
  if (data.email) {
    const existingEmail = await prisma.user.findUnique({
      where: { email: data.email },
    });
    if (existingEmail) {
      const err = new Error(`Email "${data.email}" sudah digunakan`);
      err.statusCode = 409;
      throw err;
    }
  }

  // Pastikan branch ada
  const branch = await prisma.branch.findUnique({
    where: { id: data.branchId },
  });
  if (!branch) {
    const err = new Error("Branch tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      username: data.username,
      email: data.email || null,
      passwordHash,
      role: data.role || "CASHIER",
      branchId: data.branchId,
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      branch: { select: { id: true, name: true } },
    },
  });

  logger.info(`User baru dibuat: ${user.username} (${user.role})`);
  return user;
};

// ─── Update User ───────────────────────────────────────────────────────────
export const updateUser = async (id, data, requestUser) => {
  await getUserById(id);

  // Cegah OWNER mengubah role OWNER lain (kecuali diri sendiri)
  if (data.role === "OWNER" && requestUser.role !== "OWNER") {
    const err = new Error(
      "Hanya OWNER yang bisa membuat user dengan role OWNER",
    );
    err.statusCode = 403;
    throw err;
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      updatedAt: true,
      branch: { select: { id: true, name: true } },
    },
  });

  logger.info(`User diupdate: ${updated.username}`);
  return updated;
};

// ─── Delete User ───────────────────────────────────────────────────────────
export const deleteUser = async (id, requestUserId) => {
  if (id === requestUserId) {
    const err = new Error("Tidak bisa menghapus akun sendiri");
    err.statusCode = 400;
    throw err;
  }

  const user = await getUserById(id);

  const txCount = await prisma.transaction.count({
    where: { cashierId: id },
  });

  if (txCount > 0) {
    // Soft delete
    await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });
    return { message: "User dinonaktifkan karena memiliki riwayat transaksi" };
  }

  // Hard delete + hapus refresh token
  await prisma.refreshToken.deleteMany({ where: { userId: id } });
  await prisma.user.delete({ where: { id } });

  logger.info(`User dihapus: ${user.username}`);
  return { message: "User berhasil dihapus" };
};

// ─── Change Password (user sendiri) ───────────────────────────────────────
export const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isValid) {
    const err = new Error("Password lama salah");
    err.statusCode = 401;
    throw err;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  // Invalidate semua refresh token
  await prisma.refreshToken.deleteMany({ where: { userId } });

  logger.info(`Password diubah: userId ${userId}`);
};

// ─── Reset Password (by admin) ─────────────────────────────────────────────
export const resetPassword = async (userId, newPassword) => {
  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  // Invalidate semua refresh token user tersebut
  await prisma.refreshToken.deleteMany({ where: { userId } });

  logger.info(`Password di-reset oleh admin: userId ${userId}`);
};
