import Joi from "joi";

export const createCategorySchema = Joi.object({
  name: Joi.string().min(2).max(50).required().messages({
    "string.empty": "Nama kategori tidak boleh kosong",
    "any.required": "Nama kategori wajib diisi",
  }),
  color: Joi.string()
    .pattern(/^#[0-9A-Fa-f]{6}$/)
    .default("#6366F1")
    .messages({
      "string.pattern.base": "Format warna harus hex, contoh: #6366F1",
    }),
  icon: Joi.string().max(10).optional().allow("", null),
});

export const updateCategorySchema = Joi.object({
  name: Joi.string().min(2).max(50).messages({
    "string.empty": "Nama kategori tidak boleh kosong",
  }),
  color: Joi.string()
    .pattern(/^#[0-9A-Fa-f]{6}$/)
    .messages({
      "string.pattern.base": "Format warna harus hex, contoh: #6366F1",
    }),
  icon: Joi.string().max(10).optional().allow("", null),
  isActive: Joi.boolean(),
})
  .min(1)
  .messages({
    "object.min": "Minimal satu field harus diisi",
  });
