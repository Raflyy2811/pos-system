import prisma from "../../lib/prisma.js";
import { generateInvoiceNo } from "../../utils/invoice-generator.js";
import { getPagination } from "../../utils/pagination.js";
import { startOfDay, endOfDay } from "../../utils/date.js";
import logger from "../../lib/logger.js";

// ─── Create Transaction ────────────────────────────────────────────────────
export const createTransaction = async (data, cashierId, branchId) => {
  const {
    items,
    paymentMethod = "CASH",
    paidAmount,
    customerId = null,
    discountAmount = 0,
    taxPercent = 0,
    notes = null,
  } = data;

  // ── 1. Ambil semua produk sekaligus ──────────────────────────────────────
  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });

  // ── 2. Validasi produk & stok ─────────────────────────────────────────────
  const productMap = {};
  for (const product of products) {
    productMap[product.id] = product;
  }

  for (const item of items) {
    const product = productMap[item.productId];

    if (!product) {
      const err = new Error(
        `Produk dengan ID "${item.productId}" tidak ditemukan`,
      );
      err.statusCode = 404;
      throw err;
    }

    if (!product.isActive) {
      const err = new Error(`Produk "${product.name}" tidak aktif`);
      err.statusCode = 400;
      throw err;
    }

    if (product.stock < item.qty) {
      const err = new Error(
        `Stok "${product.name}" tidak cukup. Stok tersedia: ${product.stock}, diminta: ${item.qty}`,
      );
      err.statusCode = 400;
      throw err;
    }
  }

  // ── 3. Hitung semua angka ─────────────────────────────────────────────────
  const transactionItems = items.map((item) => {
    const product = productMap[item.productId];
    const unitPrice = Number(product.price);
    const itemDiscount = Number(item.discount || 0);
    const subtotal = unitPrice * item.qty - itemDiscount;

    return {
      productId: item.productId,
      productName: product.name,
      productSku: product.sku,
      qty: item.qty,
      unitPrice,
      discount: itemDiscount,
      subtotal: Math.max(0, subtotal),
    };
  });

  const subtotal = transactionItems.reduce((sum, i) => sum + i.subtotal, 0);
  const taxAmount = Math.round((subtotal * taxPercent) / 100);
  const totalAmount = Math.max(
    0,
    subtotal - Number(discountAmount) + taxAmount,
  );
  const changeAmount = Math.max(0, Number(paidAmount) - totalAmount);

  // ── 4. Validasi jumlah bayar ──────────────────────────────────────────────
  if (Number(paidAmount) < totalAmount) {
    const err = new Error(
      `Jumlah bayar kurang. Total: ${totalAmount}, dibayar: ${paidAmount}`,
    );
    err.statusCode = 400;
    throw err;
  }

  // ── 5. Validasi customer jika ada ─────────────────────────────────────────
  if (customerId) {
    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) {
      const err = new Error("Customer tidak ditemukan");
      err.statusCode = 404;
      throw err;
    }
  }

  // ── 6. Generate invoice number ────────────────────────────────────────────
  const invoiceNo = generateInvoiceNo("INV");

  // ── 7. Semua operasi DB dalam satu transaksi ──────────────────────────────
  const result = await prisma.$transaction(async (tx) => {
    // Buat transaksi utama
    const transaction = await tx.transaction.create({
      data: {
        invoiceNo,
        subtotal,
        discountAmount: Number(discountAmount),
        taxAmount,
        totalAmount,
        paidAmount: Number(paidAmount),
        changeAmount,
        paymentMethod,
        status: "COMPLETED",
        notes,
        cashierId,
        branchId,
        ...(customerId && { customerId }),
        items: {
          create: transactionItems,
        },
      },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, sku: true, name: true },
            },
          },
        },
        cashier: { select: { id: true, name: true, username: true } },
        customer: { select: { id: true, name: true, phone: true } },
        branch: { select: { id: true, name: true } },
      },
    });

    // Kurangi stok & catat mutasi untuk setiap item
    for (const item of transactionItems) {
      const product = productMap[item.productId];
      const qtyBefore = product.stock;
      const qtyAfter = qtyBefore - item.qty;

      await tx.product.update({
        where: { id: item.productId },
        data: { stock: qtyAfter },
      });

      await tx.stockMutation.create({
        data: {
          type: "OUT",
          qty: item.qty,
          qtyBefore,
          qtyAfter,
          notes: `Transaksi ${invoiceNo}`,
          productId: item.productId,
          branchId,
        },
      });
    }

    // Update totalSpent customer jika ada
    if (customerId) {
      await tx.customer.update({
        where: { id: customerId },
        data: {
          totalSpent: { increment: totalAmount },
          points: { increment: Math.floor(totalAmount / 10000) },
        },
      });
    }

    return transaction;
  });

  logger.info(`Transaksi dibuat: ${invoiceNo} — Total: ${totalAmount}`);
  return result;
};

// ─── Get All Transactions ──────────────────────────────────────────────────
export const getAllTransactions = async (query = {}, requestUser) => {
  const {
    page = 1,
    limit = 20,
    startDate,
    endDate,
    status,
    cashierId,
    paymentMethod,
  } = query;

  const { skip } = getPagination({ page, limit });

  // Cashier hanya bisa lihat transaksi miliknya
  const effectiveCashierId =
    requestUser.role === "CASHIER" ? requestUser.id : cashierId;

  const where = {
    ...(effectiveCashierId && { cashierId: effectiveCashierId }),
    ...(status && { status }),
    ...(paymentMethod && { paymentMethod }),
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
    prisma.transaction.findMany({
      where,
      include: {
        cashier: { select: { id: true, name: true, username: true } },
        customer: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: Number(skip),
      take: Number(limit),
    }),
    prisma.transaction.count({ where }),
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

// ─── Get Transaction By ID ─────────────────────────────────────────────────
export const getTransactionById = async (id, requestUser) => {
  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: { select: { id: true, sku: true, name: true } },
        },
      },
      cashier: { select: { id: true, name: true, username: true } },
      customer: { select: { id: true, name: true, phone: true } },
      branch: { select: { id: true, name: true } },
    },
  });

  if (!transaction) {
    const err = new Error("Transaksi tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  // Cashier hanya bisa lihat transaksi miliknya
  if (
    requestUser.role === "CASHIER" &&
    transaction.cashierId !== requestUser.id
  ) {
    const err = new Error("Akses ditolak");
    err.statusCode = 403;
    throw err;
  }

  return transaction;
};

// ─── Void Transaction ──────────────────────────────────────────────────────
export const voidTransaction = async (id, reason, requestUser) => {
  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!transaction) {
    const err = new Error("Transaksi tidak ditemukan");
    err.statusCode = 404;
    throw err;
  }

  if (transaction.status !== "COMPLETED") {
    const err = new Error(
      `Transaksi tidak bisa di-void. Status saat ini: ${transaction.status}`,
    );
    err.statusCode = 400;
    throw err;
  }

  const result = await prisma.$transaction(async (tx) => {
    // Update status transaksi
    const voided = await tx.transaction.update({
      where: { id },
      data: {
        status: "VOIDED",
        notes: transaction.notes
          ? `${transaction.notes} | VOID: ${reason}`
          : `VOID: ${reason}`,
      },
      include: {
        items: true,
        cashier: { select: { id: true, name: true } },
      },
    });

    // Kembalikan stok setiap item
    for (const item of transaction.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
      });
      const qtyBefore = product.stock;
      const qtyAfter = qtyBefore + item.qty;

      await tx.product.update({
        where: { id: item.productId },
        data: { stock: qtyAfter },
      });

      await tx.stockMutation.create({
        data: {
          type: "VOID_RETURN",
          qty: item.qty,
          qtyBefore,
          qtyAfter,
          notes: `Void transaksi ${transaction.invoiceNo} — ${reason}`,
          productId: item.productId,
          branchId: transaction.branchId,
        },
      });
    }

    // Kurangi totalSpent customer jika ada
    if (transaction.customerId) {
      await tx.customer.update({
        where: { id: transaction.customerId },
        data: {
          totalSpent: { decrement: Number(transaction.totalAmount) },
          points: {
            decrement: Math.floor(Number(transaction.totalAmount) / 10000),
          },
        },
      });
    }

    return voided;
  });

  logger.info(
    `Transaksi di-void: ${transaction.invoiceNo} oleh ${requestUser.username} — ${reason}`,
  );

  return result;
};

// ─── Get Summary Hari Ini ──────────────────────────────────────────────────
export const getTodaySummary = async (branchId) => {
  const today = new Date();

  const where = {
    branchId,
    status: "COMPLETED",
    createdAt: {
      gte: startOfDay(today),
      lte: endOfDay(today),
    },
  };

  const [transactions, aggregate] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.aggregate({
      where,
      _sum: { totalAmount: true },
      _avg: { totalAmount: true },
    }),
  ]);

  return {
    totalTransactions: transactions,
    totalRevenue: Number(aggregate._sum.totalAmount || 0),
    averageTransaction: Number(aggregate._avg.totalAmount || 0),
    date: today.toISOString().slice(0, 10),
  };
};
