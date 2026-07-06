import { Router } from "express";
import * as customerController from "./customer.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize, ROLES } from "../../middleware/rbac.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  createCustomerSchema,
  updateCustomerSchema,
  adjustPointsSchema,
} from "./customer.validator.js";

const router = Router();

router.use(authenticate);

// GET — semua role
router.get("/", customerController.getAllCustomers);
router.get("/phone/:phone", customerController.getCustomerByPhone);
router.get("/:id", customerController.getCustomerById);
router.get("/:id/transactions", customerController.getCustomerTransactions);

// POST/PUT/DELETE — semua role bisa buat & update customer
router.post(
  "/",
  validate(createCustomerSchema),
  customerController.createCustomer,
);

router.put(
  "/:id",
  validate(updateCustomerSchema),
  customerController.updateCustomer,
);

router.delete(
  "/:id",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  customerController.deleteCustomer,
);

// Adjust points — OWNER & MANAGER
router.post(
  "/:id/points",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(adjustPointsSchema),
  customerController.adjustPoints,
);

export default router;
