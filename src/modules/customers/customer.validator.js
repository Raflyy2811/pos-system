import Joi from "joi";

export const createCustomerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required().messages({
    "any.required": "Nama customer wajib diisi",
    "string.empty": "Nama customer tidak boleh kosong",
  }),
  phone: Joi.string()
    .pattern(/^(\+62|62|0)[0-9]{8,13}$/)
    .optional()
    .allow("", null)
    .messages({
      "string.pattern.base": "Format nomor HP tidak valid",
    }),
  email: Joi.string().email().optional().allow("", null).messages({
    "string.email": "Format email tidak valid",
  }),
  address: Joi.string().max(255).optional().allow("", null),
});

export const updateCustomerSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  phone: Joi.string()
    .pattern(/^(\+62|62|0)[0-9]{8,13}$/)
    .optional()
    .allow("", null)
    .messages({
      "string.pattern.base": "Format nomor HP tidak valid",
    }),
  email: Joi.string().email().optional().allow("", null),
  address: Joi.string().max(255).optional().allow("", null),
  isActive: Joi.boolean(),
})
  .min(1)
  .messages({
    "object.min": "Minimal satu field harus diisi",
  });

export const adjustPointsSchema = Joi.object({
  points: Joi.number().integer().required().messages({
    "any.required": "Jumlah poin wajib diisi",
  }),
  notes: Joi.string().max(255).optional().allow("", null),
});
