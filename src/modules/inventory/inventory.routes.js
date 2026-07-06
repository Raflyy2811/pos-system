import { Router } from "express";
import * as inventoryController from "./inventory.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize, ROLES } from "../../middleware/rbac.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { stockAdjustmentSchema } from "./inventory.validator.js";

const router = Router();

router.use(authenticate);

// Summary & mutations — semua role
router.get("/summary", inventoryController.getStockSummary);
router.get("/mutations", inventoryController.getStockMutations);
router.get("/history/:productId", inventoryController.getProductStockHistory);

// Adjust stock — OWNER & MANAGER only
router.post(
  "/adjust",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(stockAdjustmentSchema),
  inventoryController.adjustStock,
);

export default router;
