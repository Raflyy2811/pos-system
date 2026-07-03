import prisma from "../../lib/prisma.js";

// ─── Get All Categories ────────────────────────────────────────────────────
export const getAllCategories = async (query = {}) => {
  const { includeInactive = false } = query;

  const categories = await prisma.category.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
    },
    include: {
      _count: { select: { products: true } },
    },
    orderBy: { name: "asc" },
  });

  return categories.map((cat) => ({
    ...cat,
    productCount: cat._count.products,
    _count: undefined,
  }));
};

// ─── Get Category By ID ────────────────────────────────────────────────────
export const getCategoryById = async (id) => {
  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      _count: { select: { products: true } },
    },
  });

  if (!category) {
    const err = new Error("Kategori tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  return {
    ...category,
    productCount: category._count.products,
    _count: undefined,
  };
};

// ─── Create Category ───────────────────────────────────────────────────────
export const createCategory = async (data) => {
  // Cek nama duplikat
  const existing = await prisma.category.findUnique({
    where: { name: data.name },
  });

  if (existing) {
    const err = new Error(`Kategori "${data.name}" sudah ada`);
    err.statusCode = 409;
    throw err;
  }

  return prisma.category.create({ data });
};

// ─── Update Category ───────────────────────────────────────────────────────
export const updateCategory = async (id, data) => {
  // Pastikan ada
  await getCategoryById(id);

  // Cek nama duplikat jika nama diubah
  if (data.name) {
    const existing = await prisma.category.findFirst({
      where: { name: data.name, NOT: { id } },
    });
    if (existing) {
      const err = new Error(`Kategori "${data.name}" sudah ada`);
      err.statusCode = 409;
      throw err;
    }
  }

  return prisma.category.update({ where: { id }, data });
};

// ─── Delete Category ───────────────────────────────────────────────────────
export const deleteCategory = async (id) => {
  await getCategoryById(id);

  // Cek apakah kategori dipakai produk
  const productCount = await prisma.product.count({
    where: { categoryId: id },
  });

  if (productCount > 0) {
    const err = new Error(
      `Kategori tidak bisa dihapus karena dipakai oleh ${productCount} produk`,
    );
    err.statusCode = 409;
    throw err;
  }

  return prisma.category.delete({ where: { id } });
};
