import { Router } from "express";
import * as userController from "./user.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize, ROLES } from "../../middleware/rbac.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  createUserSchema,
  updateUserSchema,
  changePasswordSchema,
  resetPasswordSchema,
} from "./user.validator.js";

const router = Router();

router.use(authenticate);

// Semua user bisa ganti password sendiri
router.post(
  "/change-password",
  validate(changePasswordSchema),
  userController.changePassword,
);

// OWNER & MANAGER only
router.get(
  "/",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  userController.getAllUsers,
);

router.get(
  "/:id",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  userController.getUserById,
);

router.post(
  "/",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(createUserSchema),
  userController.createUser,
);

router.put(
  "/:id",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(updateUserSchema),
  userController.updateUser,
);

router.delete("/:id", authorize(ROLES.OWNER), userController.deleteUser);

// Reset password — OWNER only
router.post(
  "/:id/reset-password",
  authorize(ROLES.OWNER),
  validate(resetPasswordSchema),
  userController.resetPassword,
);

export default router;
