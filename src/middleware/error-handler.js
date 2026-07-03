import logger from "../lib/logger.js";
import { error } from "../lib/response.js";

const errorHandler = (err, req, res, next) => {
  logger.error(`${req.method} ${req.url} - ${err.message}`, err);

  // Prisma errors
  if (err.code === "P2002") {
    return error(res, "Data sudah ada (duplikat)", 409);
  }
  if (err.code === "P2025") {
    return error(res, "Data tidak ditemukan", 404);
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return error(res, "Token tidak valid", 401);
  }
  if (err.name === "TokenExpiredError") {
    return error(res, "Token sudah expired", 401);
  }

  // Validation errors
  if (err.name === "ValidationError") {
    return error(res, err.message, 400);
  }

  return error(
    res,
    err.message || "Internal server error",
    err.statusCode || 500,
  );
};

export default errorHandler;
