import * as reportService from "./report.service.js";
import { success, paginate } from "../../lib/response.js";

export const getDailyReport = async (req, res, next) => {
  try {
    const { date } = req.query;
    const data = await reportService.getDailyReport(date, req.user.branchId);
    return success(res, data, "Laporan harian berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getMonthlyReport = async (req, res, next) => {
  try {
    const { year, month } = req.query;
    const data = await reportService.getMonthlyReport(
      year,
      month,
      req.user.branchId,
    );
    return success(res, data, "Laporan bulanan berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getTransactionReport = async (req, res, next) => {
  try {
    const { data, meta } = await reportService.getTransactionReport(
      req.query,
      req.user.branchId,
    );
    return paginate(res, data, meta, "Laporan transaksi berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getBestSellingProducts = async (req, res, next) => {
  try {
    const data = await reportService.getBestSellingProducts(
      req.query,
      req.user.branchId,
    );
    return success(res, data, "Produk terlaris berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getCashierReport = async (req, res, next) => {
  try {
    const data = await reportService.getCashierReport(
      req.query,
      req.user.branchId,
    );
    return success(res, data, "Laporan kasir berhasil diambil");
  } catch (err) {
    next(err);
  }
};
