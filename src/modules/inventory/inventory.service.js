import prisma from "../../lib/prisma.js";
import { getPagination } from "../../utils/pagination.js";
import { startOfDay, endOfDay } from "../../utils/date.js";
import logger from "../../lib/logger.js";

// ─── Adjust Stock ──────────────────────────────────────────────────────────
export const adjustStock = async (data, branchId) => {
  const { productId, type, qty, notes } = data;

  // Ambil produk
  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product) {
    const err = new Error("Produk tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  if (!product.isActive) {
    const err = new Error("Produk tidak aktif");
    err.statusCode = 400;
    throw err;
  }

  const qtyBefore = product.stock;
  let qtyAfter;

  if (type === "IN") {
    qtyAfter = qtyBefore + qty;
  } else if (type === "OUT") {
    if (qtyBefore < qty) {
      const err = new Error(
        `Stok tidak cukup. Tersedia: ${qtyBefore}, diminta: ${qty}`,
      );
      err.statusCode = 400;
      throw err;
    }
    qtyAfter = qtyBefore - qty;
  } else if (type === "ADJUSTMENT") {
    qtyAfter = qty; // set langsung ke nilai ini
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id: productId },
      data: { stock: qtyAfter },
      include: {
        category: { select: { id: true, name: true } },
      },
    });

    const mutation = await tx.stockMutation.create({
      data: {
        type,
        qty,
        qtyBefore,
        qtyAfter,
        notes: notes || null,
        productId,
        branchId,
      },
    });

    return { product: updated, mutation };
  });

  logger.info(`Stock ${type}: ${product.name} | ${qtyBefore} → ${qtyAfter}`);

  return result;
};

// ─── Get Stock Mutations ───────────────────────────────────────────────────
export const getStockMutations = async (query = {}) => {
  const { productId, type, startDate, endDate, page = 1, limit = 20 } = query;

  const { skip } = getPagination({ page, limit });

  const where = {
    ...(productId && { productId }),
    ...(type && { type }),
    ...(startDate || endDate
      ? {
          createdAt: {
            ...(startDate && { gte: startOfDay(new Date(startDate)) }),
            ...(endDate && { lte: endOfDay(new Date(endDate)) }),
          },
        }
      : {}),
  };

  const [data, total] = await Promise.all([
    prisma.stockMutation.findMany({
      where,
      include: {
        product: {
          select: { id: true, sku: true, name: true, unit: true },
        },
        branch: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: Number(skip),
      take: Number(limit),
    }),
    prisma.stockMutation.count({ where }),
  ]);

  return { data, meta: { total, page: Number(page), limit: Number(limit) } };
};

// ─── Get Stock Summary ─────────────────────────────────────────────────────
export const getStockSummary = async (branchId) => {
  const [totalProducts, lowStockProducts, outOfStockProducts] =
    await Promise.all([
      // Total produk aktif
      prisma.product.count({ where: { isActive: true } }),

      // Produk stok rendah (stock <= minStock)
      prisma.product.findMany({
        where: {
          isActive: true,
          stock: { gt: 0 },
        },
        select: {
          id: true,
          sku: true,
          name: true,
          stock: true,
          minStock: true,
          unit: true,
          category: { select: { name: true } },
        },
        orderBy: { stock: "asc" },
      }),

      // Produk habis
      prisma.product.count({
        where: { isActive: true, stock: 0 },
      }),
    ]);

  const lowStock = lowStockProducts.filter((p) => p.stock <= p.minStock);

  return {
    totalProducts,
    lowStockCount: lowStock.length,
    outOfStockCount: outOfStockProducts,
    lowStockProducts: lowStock,
  };
};

// ─── Get Product Stock History ─────────────────────────────────────────────
export const getProductStockHistory = async (productId, query = {}) => {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      sku: true,
      name: true,
      stock: true,
      minStock: true,
      unit: true,
    },
  });

  if (!product) {
    const err = new Error("Produk tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  const { page = 1, limit = 20 } = query;
  const { skip } = getPagination({ page, limit });

  const [mutations, total] = await Promise.all([
    prisma.stockMutation.findMany({
      where: { productId },
      include: {
        branch: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: Number(skip),
      take: Number(limit),
    }),
    prisma.stockMutation.count({ where: { productId } }),
  ]);

  return {
    product,
    mutations,
    meta: { total, page: Number(page), limit: Number(limit) },
  };
};
