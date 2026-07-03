import Joi from "joi";

export const loginSchema = Joi.object({
  username: Joi.string().min(3).max(50).required().messages({
    "string.empty": "Username tidak boleh kosong",
    "any.required": "Username wajib diisi",
  }),
  password: Joi.string().min(6).required().messages({
    "string.empty": "Password tidak boleh kosong",
    "any.required": "Password wajib diisi",
  }),
});

export const refreshSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    "any.required": "Refresh token wajib diisi",
  }),
});

export const changePinSchema = Joi.object({
  pin: Joi.string().length(6).pattern(/^\d+$/).required().messages({
    "string.length": "PIN harus 6 digit",
    "string.pattern.base": "PIN hanya boleh angka",
    "any.required": "PIN wajib diisi",
  }),
  confirmPin: Joi.string().valid(Joi.ref("pin")).required().messages({
    "any.only": "Konfirmasi PIN tidak cocok",
    "any.required": "Konfirmasi PIN wajib diisi",
  }),
});
