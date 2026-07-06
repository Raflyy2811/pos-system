import prisma from "../../lib/prisma.js";
import { startOfDay, endOfDay } from "../../utils/date.js";
import { getPagination } from "../../utils/pagination.js";

// ─── Laporan Harian ────────────────────────────────────────────────────────
export const getDailyReport = async (date, branchId) => {
  const targetDate = date ? new Date(date) : new Date();
  const start = startOfDay(targetDate);
  const end = endOfDay(targetDate);

  const where = {
    branchId,
    status: "COMPLETED",
    createdAt: { gte: start, lte: end },
  };

  const [transactions, aggregate, paymentBreakdown, topProducts] =
    await Promise.all([
      // Total transaksi
      prisma.transaction.count({ where }),

      // Agregasi keuangan
      prisma.transaction.aggregate({
        where,
        _sum: {
          totalAmount: true,
          discountAmount: true,
          taxAmount: true,
        },
        _avg: { totalAmount: true },
        _max: { totalAmount: true },
        _min: { totalAmount: true },
      }),

      // Breakdown per metode pembayaran
      prisma.transaction.groupBy({
        by: ["paymentMethod"],
        where,
        _count: { id: true },
        _sum: { totalAmount: true },
      }),

      // Top 10 produk terlaris hari ini
      prisma.transactionItem.groupBy({
        by: ["productId", "productName", "productSku"],
        where: {
          transaction: {
            branchId,
            status: "COMPLETED",
            createdAt: { gte: start, lte: end },
          },
        },
        _sum: { qty: true, subtotal: true },
        orderBy: { _sum: { qty: "desc" } },
        take: 10,
      }),
    ]);

  return {
    date: targetDate.toISOString().slice(0, 10),
    summary: {
      totalTransactions: transactions,
      totalRevenue: Number(aggregate._sum.totalAmount || 0),
      totalDiscount: Number(aggregate._sum.discountAmount || 0),
      totalTax: Number(aggregate._sum.taxAmount || 0),
      averageTransaction: Number(aggregate._avg.totalAmount || 0),
      maxTransaction: Number(aggregate._max.totalAmount || 0),
      minTransaction: Number(aggregate._min.totalAmount || 0),
    },
    paymentBreakdown: paymentBreakdown.map((p) => ({
      method: p.paymentMethod,
      count: p._count.id,
      total: Number(p._sum.totalAmount || 0),
    })),
    topProducts: topProducts.map((p) => ({
      productId: p.productId,
      productName: p.productName,
      productSku: p.productSku,
      totalQty: p._sum.qty,
      totalRevenue: Number(p._sum.subtotal || 0),
    })),
  };
};

// ─── Laporan Bulanan ───────────────────────────────────────────────────────
export const getMonthlyReport = async (year, month, branchId) => {
  const targetYear = parseInt(year) || new Date().getFullYear();
  const targetMonth = parseInt(month) || new Date().getMonth() + 1;

  const start = new Date(targetYear, targetMonth - 1, 1);
  const end = new Date(targetYear, targetMonth, 0, 23, 59, 59, 999);

  const where = {
    branchId,
    status: "COMPLETED",
    createdAt: { gte: start, lte: end },
  };

  const [aggregate, paymentBreakdown, topProducts, dailyBreakdown] =
    await Promise.all([
      prisma.transaction.aggregate({
        where,
        _count: { id: true },
        _sum: { totalAmount: true, discountAmount: true },
        _avg: { totalAmount: true },
      }),

      prisma.transaction.groupBy({
        by: ["paymentMethod"],
        where,
        _count: { id: true },
        _sum: { totalAmount: true },
      }),

      // Top 10 produk terlaris bulan ini
      prisma.transactionItem.groupBy({
        by: ["productId", "productName", "productSku"],
        where: {
          transaction: {
            branchId,
            status: "COMPLETED",
            createdAt: { gte: start, lte: end },
          },
        },
        _sum: { qty: true, subtotal: true },
        orderBy: { _sum: { subtotal: "desc" } },
        take: 10,
      }),

      // Breakdown per hari dalam bulan
      prisma.transaction.findMany({
        where,
        select: { createdAt: true, totalAmount: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

  // Proses daily breakdown
  const dailyMap = {};
  for (const tx of dailyBreakdown) {
    const day = tx.createdAt.toISOString().slice(0, 10);
    if (!dailyMap[day]) dailyMap[day] = { date: day, count: 0, revenue: 0 };
    dailyMap[day].count += 1;
    dailyMap[day].revenue += Number(tx.totalAmount);
  }

  return {
    year: targetYear,
    month: targetMonth,
    summary: {
      totalTransactions: aggregate._count.id,
      totalRevenue: Number(aggregate._sum.totalAmount || 0),
      totalDiscount: Number(aggregate._sum.discountAmount || 0),
      averageTransaction: Number(aggregate._avg.totalAmount || 0),
    },
    paymentBreakdown: paymentBreakdown.map((p) => ({
      method: p.paymentMethod,
      count: p._count.id,
      total: Number(p._sum.totalAmount || 0),
    })),
    topProducts: topProducts.map((p) => ({
      productId: p.productId,
      productName: p.productName,
      productSku: p.productSku,
      totalQty: p._sum.qty,
      totalRevenue: Number(p._sum.subtotal || 0),
    })),
    dailyBreakdown: Object.values(dailyMap),
  };
};

// ─── Laporan Transaksi (dengan filter lengkap) ─────────────────────────────
export const getTransactionReport = async (query, branchId) => {
  const {
    startDate,
    endDate,
    paymentMethod,
    cashierId,
    page = 1,
    limit = 50,
  } = query;

  const { skip } = getPagination({ page, limit });

  const where = {
    branchId,
    status: "COMPLETED",
    ...(startDate &&
      endDate && {
        createdAt: {
          gte: startOfDay(new Date(startDate)),
          lte: endOfDay(new Date(endDate)),
        },
      }),
    ...(paymentMethod && { paymentMethod }),
    ...(cashierId && { cashierId }),
  };

  const [data, total, aggregate] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: {
        cashier: { select: { id: true, name: true } },
        customer: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: Number(skip),
      take: Number(limit),
    }),
    prisma.transaction.count({ where }),
    prisma.transaction.aggregate({
      where,
      _sum: { totalAmount: true },
    }),
  ]);

  return {
    data: data.map((t) => ({
      ...t,
      itemCount: t._count.items,
      _count: undefined,
    })),
    meta: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalRevenue: Number(aggregate._sum.totalAmount || 0),
    },
  };
};

// ─── Laporan Produk Terlaris ───────────────────────────────────────────────
export const getBestSellingProducts = async (query, branchId) => {
  const { startDate, endDate, limit = 10, categoryId } = query;

  const start = startDate
    ? startOfDay(new Date(startDate))
    : startOfDay(new Date(new Date().setDate(1))); // awal bulan ini

  const end = endDate ? endOfDay(new Date(endDate)) : endOfDay(new Date());

  const items = await prisma.transactionItem.groupBy({
    by: ["productId", "productName", "productSku"],
    where: {
      transaction: {
        branchId,
        status: "COMPLETED",
        createdAt: { gte: start, lte: end },
      },
    },
    _sum: { qty: true, subtotal: true },
    _count: { id: true },
    orderBy: { _sum: { subtotal: "desc" } },
    take: Number(limit),
  });

  // Ambil data produk lengkap
  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
      ...(categoryId && { categoryId }),
    },
    include: {
      category: { select: { id: true, name: true, color: true } },
    },
  });

  const productMap = {};
  products.forEach((p) => {
    productMap[p.id] = p;
  });

  return items
    .filter((i) => productMap[i.productId])
    .map((i, index) => ({
      rank: index + 1,
      productId: i.productId,
      productName: i.productName,
      productSku: i.productSku,
      category: productMap[i.productId]?.category || null,
      currentStock: productMap[i.productId]?.stock || 0,
      totalQtySold: i._sum.qty,
      totalRevenue: Number(i._sum.subtotal || 0),
      totalTransactions: i._count.id,
    }));
};

// ─── Laporan Kasir ─────────────────────────────────────────────────────────
export const getCashierReport = async (query, branchId) => {
  const { startDate, endDate } = query;

  const start = startDate
    ? startOfDay(new Date(startDate))
    : startOfDay(new Date());

  const end = endDate ? endOfDay(new Date(endDate)) : endOfDay(new Date());

  const where = {
    branchId,
    status: "COMPLETED",
    createdAt: { gte: start, lte: end },
  };

  const data = await prisma.transaction.groupBy({
    by: ["cashierId"],
    where,
    _count: { id: true },
    _sum: { totalAmount: true },
    _avg: { totalAmount: true },
    orderBy: { _sum: { totalAmount: "desc" } },
  });

  // Ambil nama kasir
  const cashierIds = data.map((d) => d.cashierId);
  const cashiers = await prisma.user.findMany({
    where: { id: { in: cashierIds } },
    select: { id: true, name: true, username: true },
  });

  const cashierMap = {};
  cashiers.forEach((c) => {
    cashierMap[c.id] = c;
  });

  return data.map((d) => ({
    cashier: cashierMap[d.cashierId] || { id: d.cashierId, name: "Unknown" },
    totalTransactions: d._count.id,
    totalRevenue: Number(d._sum.totalAmount || 0),
    averageTransaction: Number(d._avg.totalAmount || 0),
  }));
};
