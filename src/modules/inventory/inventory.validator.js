import Joi from "joi";

export const stockAdjustmentSchema = Joi.object({
  productId: Joi.string().required().messages({
    "any.required": "Product ID wajib diisi",
  }),
  type: Joi.string().valid("IN", "OUT", "ADJUSTMENT").required().messages({
    "any.required": "Tipe mutasi wajib diisi",
    "any.only": "Tipe harus IN, OUT, atau ADJUSTMENT",
  }),
  qty: Joi.number().integer().min(1).required().messages({
    "any.required": "Quantity wajib diisi",
    "number.min": "Quantity minimal 1",
  }),
  notes: Joi.string().max(255).optional().allow("", null),
});

export const stockMutationQuerySchema = Joi.object({
  productId: Joi.string().optional(),
  type: Joi.string().valid("IN", "OUT", "ADJUSTMENT", "VOID_RETURN").optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});
