import { Router } from "express";
import * as authController from "./auth.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { authLimiter } from "../../middleware/rate-limiter.js";
import {
  loginSchema,
  refreshSchema,
  changePinSchema,
} from "./auth.validator.js";

const router = Router();

// Public routes — tidak perlu token
router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post("/refresh", validate(refreshSchema), authController.refresh);
router.post("/logout", authController.logout);

// Protected routes — wajib login
router.use(authenticate);

router.get("/profile", authController.getProfile);
router.post("/logout-all", authController.logoutAll);
router.post("/change-pin", validate(changePinSchema), authController.changePin);
router.post("/verify-pin", authController.verifyPin);

export default router;
