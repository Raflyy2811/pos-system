import * as productService from "./product.service.js";
import { success, created, paginate } from "../../lib/response.js";

export const getAllProducts = async (req, res, next) => {
  try {
    const { data, meta } = await productService.getAllProducts(req.query);
    return paginate(res, data, meta, "Produk berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const data = await productService.getProductById(req.params.id);
    return success(res, data, "Produk berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getProductByBarcode = async (req, res, next) => {
  try {
    const data = await productService.getProductByBarcode(req.params.barcode);
    return success(res, data, "Produk ditemukan");
  } catch (err) {
    next(err);
  }
};

export const getLowStockProducts = async (req, res, next) => {
  try {
    const data = await productService.getLowStockProducts();
    return success(res, data, "Produk stok rendah berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const data = await productService.createProduct(req.body);
    return created(res, data, "Produk berhasil dibuat");
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const data = await productService.updateProduct(req.params.id, req.body);
    return success(res, data, "Produk berhasil diupdate");
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    await productService.deleteProduct(req.params.id);
    return success(res, null, "Produk berhasil dihapus");
  } catch (err) {
    next(err);
  }
};
