import Joi from "joi";

export const createUserSchema = Joi.object({
  name: Joi.string().min(2).max(100).required().messages({
    "any.required": "Nama wajib diisi",
    "string.empty": "Nama tidak boleh kosong",
  }),
  username: Joi.string().min(3).max(50).alphanum().required().messages({
    "any.required": "Username wajib diisi",
    "string.alphanum": "Username hanya boleh huruf dan angka",
  }),
  email: Joi.string().email().optional().allow("", null),
  password: Joi.string().min(6).required().messages({
    "any.required": "Password wajib diisi",
    "string.min": "Password minimal 6 karakter",
  }),
  role: Joi.string().valid("OWNER", "MANAGER", "CASHIER").default("CASHIER"),
  branchId: Joi.string().required().messages({
    "any.required": "Branch wajib dipilih",
  }),
});

export const updateUserSchema = Joi.object({
  name: Joi.string().min(2).max(100),
  email: Joi.string().email().optional().allow("", null),
  role: Joi.string().valid("OWNER", "MANAGER", "CASHIER"),
  branchId: Joi.string(),
  isActive: Joi.boolean(),
})
  .min(1)
  .messages({
    "object.min": "Minimal satu field harus diisi",
  });

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    "any.required": "Password lama wajib diisi",
  }),
  newPassword: Joi.string().min(6).required().messages({
    "any.required": "Password baru wajib diisi",
    "string.min": "Password baru minimal 6 karakter",
  }),
  confirmPassword: Joi.string()
    .valid(Joi.ref("newPassword"))
    .required()
    .messages({
      "any.only": "Konfirmasi password tidak cocok",
      "any.required": "Konfirmasi password wajib diisi",
    }),
});

export const resetPasswordSchema = Joi.object({
  newPassword: Joi.string().min(6).required().messages({
    "any.required": "Password baru wajib diisi",
    "string.min": "Password baru minimal 6 karakter",
  }),
});
