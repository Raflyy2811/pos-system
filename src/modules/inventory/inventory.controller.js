import * as inventoryService from "./inventory.service.js";
import { success, paginate } from "../../lib/response.js";

// POST /api/v1/inventory/adjust
export const adjustStock = async (req, res, next) => {
  try {
    const data = await inventoryService.adjustStock(
      req.body,
      req.user.branchId,
    );
    return success(res, data, "Stok berhasil diperbarui");
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/inventory/mutations
export const getStockMutations = async (req, res, next) => {
  try {
    const { data, meta } = await inventoryService.getStockMutations(req.query);
    return paginate(res, data, meta, "Mutasi stok berhasil diambil");
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/inventory/summary
export const getStockSummary = async (req, res, next) => {
  try {
    const data = await inventoryService.getStockSummary(req.user.branchId);
    return success(res, data, "Ringkasan stok berhasil diambil");
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/inventory/history/:productId
export const getProductStockHistory = async (req, res, next) => {
  try {
    const data = await inventoryService.getProductStockHistory(
      req.params.productId,
      req.query,
    );
    return success(res, data, "Riwayat stok berhasil diambil");
  } catch (err) {
    next(err);
  }
};
