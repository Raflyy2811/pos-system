import Joi from "joi";

export const createTransactionSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.string().required().messages({
          "any.required": "Product ID wajib diisi",
        }),
        qty: Joi.number().integer().min(1).required().messages({
          "number.min": "Quantity minimal 1",
          "any.required": "Quantity wajib diisi",
        }),
        discount: Joi.number().min(0).default(0),
      }),
    )
    .min(1)
    .required()
    .messages({
      "array.min": "Minimal 1 item transaksi",
      "any.required": "Items wajib diisi",
    }),

  paymentMethod: Joi.string()
    .valid("CASH", "QRIS", "DEBIT_CARD", "CREDIT_CARD", "TRANSFER")
    .default("CASH"),

  paidAmount: Joi.number().min(0).required().messages({
    "any.required": "Jumlah bayar wajib diisi",
    "number.min": "Jumlah bayar tidak boleh negatif",
  }),

  customerId: Joi.string().optional().allow("", null),
  discountAmount: Joi.number().min(0).default(0),
  taxPercent: Joi.number().min(0).max(100).default(0),
  notes: Joi.string().max(255).optional().allow("", null),
});

export const voidTransactionSchema = Joi.object({
  reason: Joi.string().min(3).max(255).required().messages({
    "any.required": "Alasan void wajib diisi",
    "string.min": "Alasan minimal 3 karakter",
  }),
});

export const listTransactionSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  status: Joi.string().valid("COMPLETED", "VOIDED", "REFUNDED").optional(),
  cashierId: Joi.string().optional(),
  paymentMethod: Joi.string()
    .valid("CASH", "QRIS", "DEBIT_CARD", "CREDIT_CARD", "TRANSFER")
    .optional(),
});
