import * as categoryService from "./category.service.js";
import { success, created, error } from "../../lib/response.js";

export const getAllCategories = async (req, res, next) => {
  try {
    const data = await categoryService.getAllCategories(req.query);
    return success(res, data, "Kategori berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const getCategoryById = async (req, res, next) => {
  try {
    const data = await categoryService.getCategoryById(req.params.id);
    return success(res, data, "Kategori berhasil diambil");
  } catch (err) {
    next(err);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const data = await categoryService.createCategory(req.body);
    return created(res, data, "Kategori berhasil dibuat");
  } catch (err) {
    next(err);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const data = await categoryService.updateCategory(req.params.id, req.body);
    return success(res, data, "Kategori berhasil diupdate");
  } catch (err) {
    next(err);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    await categoryService.deleteCategory(req.params.id);
    return success(res, null, "Kategori berhasil dihapus");
  } catch (err) {
    next(err);
  }
};
