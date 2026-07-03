import { error } from "../lib/response.js";

export const validate = (schema) => {
  return (req, res, next) => {
    const { error: validationError } = schema.validate(req.body, {
      abortEarly: false,
    });

    if (validationError) {
      const messages = validationError.details.map((d) => d.message);
      return error(res, "Validasi gagal", 400, messages);
    }

    next();
  };
};
