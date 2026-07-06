import prisma from "../../lib/prisma.js";
import { startOfDay, endOfDay } from "../../utils/date.js";

export const getDashboardData = async (branchId) => {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  // Awal bulan ini
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
    23,
    59,
    59,
  );

  const whereToday = {
    branchId,
    status: "COMPLETED",
    createdAt: { gte: todayStart, lte: todayEnd },
  };

  const whereMonth = {
    branchId,
    status: "COMPLETED",
    createdAt: { gte: monthStart, lte: monthEnd },
  };

  const [
    todayStats,
    monthStats,
    lowStockProducts,
    recentTransactions,
    totalProducts,
    totalCustomers,
  ] = await Promise.all([
    // Stats hari ini
    prisma.transaction.aggregate({
      where: whereToday,
      _count: { id: true },
      _sum: { totalAmount: true },
    }),

    // Stats bulan ini
    prisma.transaction.aggregate({
      where: whereMonth,
      _count: { id: true },
      _sum: { totalAmount: true },
    }),

    // Produk stok rendah
    prisma.product.findMany({
      where: { isActive: true, stock: { lte: 10 } },
      select: {
        id: true,
        name: true,
        sku: true,
        stock: true,
        minStock: true,
        unit: true,
        category: { select: { name: true, color: true } },
      },
      orderBy: { stock: "asc" },
      take: 10,
    }),

    // 5 transaksi terakhir
    prisma.transaction.findMany({
      where: { branchId },
      include: {
        cashier: { select: { name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),

    // Total produk aktif
    prisma.product.count({ where: { isActive: true } }),

    // Total customer aktif
    prisma.customer.count({ where: { isActive: true } }),
  ]);

  const lowStock = lowStockProducts.filter((p) => p.stock <= p.minStock);

  return {
    today: {
      totalTransactions: todayStats._count.id,
      totalRevenue: Number(todayStats._sum.totalAmount || 0),
    },
    thisMonth: {
      totalTransactions: monthStats._count.id,
      totalRevenue: Number(monthStats._sum.totalAmount || 0),
    },
    inventory: {
      totalProducts,
      lowStockCount: lowStock.length,
      lowStockProducts: lowStock,
    },
    customers: {
      total: totalCustomers,
    },
    recentTransactions: recentTransactions.map((t) => ({
      id: t.id,
      invoiceNo: t.invoiceNo,
      totalAmount: Number(t.totalAmount),
      paymentMethod: t.paymentMethod,
      status: t.status,
      cashier: t.cashier,
      itemCount: t._count.items,
      createdAt: t.createdAt,
    })),
  };
};
