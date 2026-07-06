import { Router } from "express";
import * as transactionController from "./transaction.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize, ROLES } from "../../middleware/rbac.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  createTransactionSchema,
  voidTransactionSchema,
} from "./transaction.validator.js";

const router = Router();

router.use(authenticate);

// Summary — taruh sebelum /:id agar tidak bentrok
router.get("/summary/today", transactionController.getTodaySummary);

// Semua role bisa buat & lihat transaksi
router.get("/", transactionController.getAllTransactions);
router.get("/:id", transactionController.getTransactionById);
router.post(
  "/",
  validate(createTransactionSchema),
  transactionController.createTransaction,
);

// Void — hanya OWNER & MANAGER
router.post(
  "/:id/void",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(voidTransactionSchema),
  transactionController.voidTransaction,
);

export default router;
