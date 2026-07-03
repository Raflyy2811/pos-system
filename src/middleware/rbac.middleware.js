import { error } from "../lib/response.js";

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return error(res, "Unauthorized", 401);
    }

    if (!roles.includes(req.user.role)) {
      return error(res, "Akses ditolak: role tidak memiliki izin", 403);
    }

    next();
  };
};

// Role constants
export const ROLES = {
  OWNER: "OWNER",
  MANAGER: "MANAGER",
  CASHIER: "CASHIER",
};
