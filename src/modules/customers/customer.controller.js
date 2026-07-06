import * as customerService from "./customer.service.js";
import { success, created, paginate } from "../../lib/response.js";

export const getAllCustomers = async (req, res, next) => {
  try {
    const { data, meta } = await customerService.getAllCustomers(req.query);
    return paginate(res, data, meta, "Customer berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getCustomerById = async (req, res, next) => {
  try {
    const data = await customerService.getCustomerById(req.params.id);
    return success(res, data, "Customer berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getCustomerByPhone = async (req, res, next) => {
  try {
    const data = await customerService.getCustomerByPhone(req.params.phone);
    return success(res, data, "Customer ditemukan");
  } catch (err) {
    next(err);
  }
};

export const createCustomer = async (req, res, next) => {
  try {
    const data = await customerService.createCustomer(req.body);
    return created(res, data, "Customer berhasil dibuat");
  } catch (err) {
    next(err);
  }
};

export const updateCustomer = async (req, res, next) => {
  try {
    const data = await customerService.updateCustomer(req.params.id, req.body);
    return success(res, data, "Customer berhasil diupdate");
  } catch (err) {
    next(err);
  }
};

export const deleteCustomer = async (req, res, next) => {
  try {
    await customerService.deleteCustomer(req.params.id);
    return success(res, null, "Customer berhasil dihapus");
  } catch (err) {
    next(err);
  }
};

export const getCustomerTransactions = async (req, res, next) => {
  try {
    const { data, meta } = await customerService.getCustomerTransactions(
      req.params.id,
      req.query,
    );
    return paginate(
      res,
      data,
      meta,
      "Riwayat transaksi customer berhasil diambil",
    );
  } catch (err) {
    next(err);
  }
};

export const adjustPoints = async (req, res, next) => {
  try {
    const data = await customerService.adjustPoints(
      req.params.id,
      req.body.points,
      req.body.notes,
    );
    return success(res, data, "Poin customer berhasil diperbarui");
  } catch (err) {
    next(err);
  }
};
