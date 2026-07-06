import { Router } from "express";
import * as reportController from "./report.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize, ROLES } from "../../middleware/rbac.middleware.js";

const router = Router();

router.use(authenticate);
router.use(authorize(ROLES.OWNER, ROLES.MANAGER));

router.get("/daily", reportController.getDailyReport);
router.get("/monthly", reportController.getMonthlyReport);
router.get("/transactions", reportController.getTransactionReport);
router.get("/best-selling", reportController.getBestSellingProducts);
router.get("/cashiers", reportController.getCashierReport);

export default router;
