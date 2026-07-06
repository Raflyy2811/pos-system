import * as transactionService from "./transaction.service.js";
import { success, created, paginate } from "../../lib/response.js";

// POST /api/v1/transactions
export const createTransaction = async (req, res, next) => {
  try {
    const data = await transactionService.createTransaction(
      req.body,
      req.user.id,
      req.user.branchId,
    );
    return created(res, data, "Transaksi berhasil dibuat");
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/transactions
export const getAllTransactions = async (req, res, next) => {
  try {
    const { data, meta } = await transactionService.getAllTransactions(
      req.query,
      req.user,
    );
    return paginate(res, data, meta, "Transaksi berhasil diambil");
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/transactions/summary/today
export const getTodaySummary = async (req, res, next) => {
  try {
    const data = await transactionService.getTodaySummary(req.user.branchId);
    return success(res, data, "Ringkasan hari ini berhasil diambil");
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/transactions/:id
export const getTransactionById = async (req, res, next) => {
  try {
    const data = await transactionService.getTransactionById(
      req.params.id,
      req.user,
    );
    return success(res, data, "Detail transaksi berhasil diambil");
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/transactions/:id/void
export const voidTransaction = async (req, res, next) => {
  try {
    const data = await transactionService.voidTransaction(
      req.params.id,
      req.body.reason,
      req.user,
    );
    return success(res, data, "Transaksi berhasil di-void");
  } catch (err) {
    next(err);
  }
};
