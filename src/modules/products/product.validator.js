import Joi from "joi";

export const createProductSchema = Joi.object({
  sku: Joi.string().min(3).max(50).required().messages({
    "any.required": "SKU wajib diisi",
    "string.empty": "SKU tidak boleh kosong",
  }),
  name: Joi.string().min(2).max(100).required().messages({
    "any.required": "Nama produk wajib diisi",
    "string.empty": "Nama produk tidak boleh kosong",
  }),
  description: Joi.string().max(500).optional().allow("", null),
  barcode: Joi.string().max(50).optional().allow("", null),
  price: Joi.number().positive().required().messages({
    "any.required": "Harga jual wajib diisi",
    "number.positive": "Harga jual harus lebih dari 0",
  }),
  costPrice: Joi.number().min(0).default(0),
  stock: Joi.number().integer().min(0).default(0),
  minStock: Joi.number().integer().min(0).default(5),
  unit: Joi.string().max(20).default("pcs"),
  categoryId: Joi.string().required().messages({
    "any.required": "Kategori wajib dipilih",
  }),
});

export const updateProductSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  description: Joi.string().max(500).optional().allow("", null),
  barcode: Joi.string().max(50).optional().allow("", null),
  price: Joi.number().positive().messages({
    "number.positive": "Harga jual harus lebih dari 0",
  }),
  costPrice: Joi.number().min(0),
  minStock: Joi.number().integer().min(0),
  unit: Joi.string().max(20),
  categoryId: Joi.string(),
  isActive: Joi.boolean(),
})
  .min(1)
  .messages({
    "object.min": "Minimal satu field harus diisi",
  });

export const searchProductSchema = Joi.object({
  q: Joi.string().optional().allow(""),
  categoryId: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
  lowStock: Joi.boolean().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});
