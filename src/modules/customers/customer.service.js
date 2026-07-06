import prisma from "../../lib/prisma.js";
import { getPagination } from "../../utils/pagination.js";

// ─── Get All Customers ─────────────────────────────────────────────────────
export const getAllCustomers = async (query = {}) => {
  const { q, isActive, page = 1, limit = 20 } = query;
  const { skip } = getPagination({ page, limit });

  const where = {
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(isActive !== undefined && {
      isActive: isActive === "true" || isActive === true,
    }),
  };

  const [data, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { name: "asc" },
      skip: Number(skip),
      take: Number(limit),
    }),
    prisma.customer.count({ where }),
  ]);

  return { data, meta: { total, page: Number(page), limit: Number(limit) } };
};

// ─── Get Customer By ID ────────────────────────────────────────────────────
export const getCustomerById = async (id) => {
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      _count: { select: { transactions: true } },
    },
  });

  if (!customer) {
    const err = new Error("Customer tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  return {
    ...customer,
    transactionCount: customer._count.transactions,
    _count: undefined,
  };
};

// ─── Get Customer By Phone ─────────────────────────────────────────────────
export const getCustomerByPhone = async (phone) => {
  const customer = await prisma.customer.findUnique({
    where: { phone },
  });

  if (!customer) {
    const err = new Error("Customer dengan nomor HP ini tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  return customer;
};

// ─── Create Customer ───────────────────────────────────────────────────────
export const createCustomer = async (data) => {
  if (data.phone) {
    const existing = await prisma.customer.findUnique({
      where: { phone: data.phone },
    });
    if (existing) {
      const err = new Error(`Nomor HP "${data.phone}" sudah terdaftar`);
      err.statusCode = 409;
      throw err;
    }
  }

  return prisma.customer.create({ data });
};

// ─── Update Customer ───────────────────────────────────────────────────────
export const updateCustomer = async (id, data) => {
  await getCustomerById(id);

  if (data.phone) {
    const existing = await prisma.customer.findFirst({
      where: { phone: data.phone, NOT: { id } },
    });
    if (existing) {
      const err = new Error(
        `Nomor HP "${data.phone}" sudah digunakan customer lain`,
      );
      err.statusCode = 409;
      throw err;
    }
  }

  return prisma.customer.update({ where: { id }, data });
};

// ─── Delete Customer ───────────────────────────────────────────────────────
export const deleteCustomer = async (id) => {
  await getCustomerById(id);

  const txCount = await prisma.transaction.count({
    where: { customerId: id },
  });

  if (txCount > 0) {
    // Soft delete
    return prisma.customer.update({
      where: { id },
      data: { isActive: false },
    });
  }

  return prisma.customer.delete({ where: { id } });
};

// ─── Get Customer Transactions ─────────────────────────────────────────────
export const getCustomerTransactions = async (id, query = {}) => {
  await getCustomerById(id);

  const { page = 1, limit = 20 } = query;
  const { skip } = getPagination({ page, limit });

  const [data, total] = await Promise.all([
    prisma.transaction.findMany({
      where: { customerId: id, status: "COMPLETED" },
      include: {
        cashier: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: Number(skip),
      take: Number(limit),
    }),
    prisma.transaction.count({
      where: { customerId: id, status: "COMPLETED" },
    }),
  ]);

  const formatted = data.map((t) => ({
    ...t,
    itemCount: t._count.items,
    _count: undefined,
  }));

  return {
    data: formatted,
    meta: { total, page: Number(page), limit: Number(limit) },
  };
};

// ─── Adjust Points ─────────────────────────────────────────────────────────
export const adjustPoints = async (id, points, notes) => {
  const customer = await getCustomerById(id);

  const newPoints = customer.points + points;

  if (newPoints < 0) {
    const err = new Error(
      `Poin tidak cukup. Poin saat ini: ${customer.points}, dikurangi: ${Math.abs(points)}`,
    );
    err.statusCode = 400;
    throw err;
  }

  return prisma.customer.update({
    where: { id },
    data: { points: newPoints },
  });
};
