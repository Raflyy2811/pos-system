import { Router } from "express";
import * as productController from "./product.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize, ROLES } from "../../middleware/rbac.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  createProductSchema,
  updateProductSchema,
} from "./product.validator.js";

const router = Router();

router.use(authenticate);

// GET — semua role
router.get("/", productController.getAllProducts);
router.get("/low-stock", productController.getLowStockProducts);
router.get("/barcode/:barcode", productController.getProductByBarcode);
router.get("/:id", productController.getProductById);

// POST/PUT/DELETE — OWNER & MANAGER
router.post(
  "/",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(createProductSchema),
  productController.createProduct,
);

router.put(
  "/:id",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(updateProductSchema),
  productController.updateProduct,
);

router.delete(
  "/:id",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  productController.deleteProduct,
);

export default router;
