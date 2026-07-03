import prisma from "../../lib/prisma.js";
import { getPagination } from "../../utils/pagination.js";

// ─── Get All Products ──────────────────────────────────────────────────────
export const getAllProducts = async (query = {}) => {
  const { q, categoryId, isActive, lowStock, page = 1, limit = 20 } = query;
  const { skip } = getPagination({ page, limit });

  const where = {
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { barcode: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(categoryId && { categoryId }),
    ...(isActive !== undefined && {
      isActive: isActive === "true" || isActive === true,
    }),
    ...(lowStock === "true" || lowStock === true
      ? { stock: { lte: prisma.product.fields?.minStock } }
      : {}),
  };

  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, color: true, icon: true } },
      },
      orderBy: { name: "asc" },
      skip: Number(skip),
      take: Number(limit),
    }),
    prisma.product.count({ where }),
  ]);

  return { data, meta: { total, page: Number(page), limit: Number(limit) } };
};

// ─── Get Product By ID ─────────────────────────────────────────────────────
export const getProductById = async (id) => {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: { select: { id: true, name: true, color: true, icon: true } },
    },
  });

  if (!product) {
    const err = new Error("Produk tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  return product;
};

// ─── Get Product By Barcode ────────────────────────────────────────────────
export const getProductByBarcode = async (barcode) => {
  const product = await prisma.product.findUnique({
    where: { barcode },
    include: {
      category: { select: { id: true, name: true, color: true, icon: true } },
    },
  });

  if (!product) {
    const err = new Error("Produk dengan barcode ini tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  if (!product.isActive) {
    const err = new Error("Produk tidak aktif");
    err.statusCode = 400;
    throw err;
  }

  return product;
};

// ─── Create Product ────────────────────────────────────────────────────────
export const createProduct = async (data) => {
  // Cek SKU duplikat
  const existingSku = await prisma.product.findUnique({
    where: { sku: data.sku },
  });
  if (existingSku) {
    const err = new Error(`SKU "${data.sku}" sudah digunakan`);
    err.statusCode = 409;
    throw err;
  }

  // Cek barcode duplikat jika ada
  if (data.barcode) {
    const existingBarcode = await prisma.product.findUnique({
      where: { barcode: data.barcode },
    });
    if (existingBarcode) {
      const err = new Error(`Barcode "${data.barcode}" sudah digunakan`);
      err.statusCode = 409;
      throw err;
    }
  }

  // Pastikan kategori ada
  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
  });
  if (!category) {
    const err = new Error("Kategori tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  return prisma.product.create({
    data,
    include: {
      category: { select: { id: true, name: true, color: true, icon: true } },
    },
  });
};

// ─── Update Product ────────────────────────────────────────────────────────
export const updateProduct = async (id, data) => {
  await getProductById(id);

  // Cek barcode duplikat jika diubah
  if (data.barcode) {
    const existing = await prisma.product.findFirst({
      where: { barcode: data.barcode, NOT: { id } },
    });
    if (existing) {
      const err = new Error(
        `Barcode "${data.barcode}" sudah digunakan produk lain`,
      );
      err.statusCode = 409;
      throw err;
    }
  }

  return prisma.product.update({
    where: { id },
    data,
    include: {
      category: { select: { id: true, name: true, color: true, icon: true } },
    },
  });
};

// ─── Delete Product (soft delete) ─────────────────────────────────────────
export const deleteProduct = async (id) => {
  await getProductById(id);

  // Cek apakah produk pernah dipakai di transaksi
  const usedInTransaction = await prisma.transactionItem.count({
    where: { productId: id },
  });

  if (usedInTransaction > 0) {
    // Soft delete — nonaktifkan saja
    return prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
  }

  // Hard delete jika belum pernah transaksi
  return prisma.product.delete({ where: { id } });
};

// ─── Get Low Stock Products ────────────────────────────────────────────────
export const getLowStockProducts = async () => {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      stock: { lte: 10 },
    },
    include: {
      category: { select: { id: true, name: true, color: true } },
    },
    orderBy: { stock: "asc" },
  });

  // Filter yang benar-benar low stock berdasarkan minStock masing-masing
  return products.filter((p) => p.stock <= p.minStock);
};

// ─── Update Stock ──────────────────────────────────────────────────────────
export const updateStock = async (productId, qty, type, notes, branchId) => {
  const product = await getProductById(productId);

  const qtyBefore = product.stock;
  let qtyAfter;

  if (type === "IN") {
    qtyAfter = qtyBefore + qty;
  } else if (type === "OUT") {
    if (qtyBefore < qty) {
      const err = new Error(`Stok tidak cukup. Stok saat ini: ${qtyBefore}`);
      err.statusCode = 400;
      throw err;
    }
    qtyAfter = qtyBefore - qty;
  } else if (type === "ADJUSTMENT") {
    qtyAfter = qty; // set langsung
  }

  // Update stock dan catat mutasi dalam satu transaksi DB
  const [updatedProduct, mutation] = await prisma.$transaction([
    prisma.product.update({
      where: { id: productId },
      data: { stock: qtyAfter },
    }),
    prisma.stockMutation.create({
      data: {
        type,
        qty,
        qtyBefore,
        qtyAfter,
        notes,
        productId,
        branchId,
      },
    }),
  ]);

  return { product: updatedProduct, mutation };
};
