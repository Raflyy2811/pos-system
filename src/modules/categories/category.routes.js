import { Router } from "express";
import * as categoryController from "./category.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";
import { authorize, ROLES } from "../../middleware/rbac.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "./category.validator.js";

const router = Router();

// Semua route butuh login
router.use(authenticate);

// GET — semua role boleh lihat
router.get("/", categoryController.getAllCategories);
router.get("/:id", categoryController.getCategoryById);

// POST/PUT/DELETE — hanya OWNER dan MANAGER
router.post(
  "/",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(createCategorySchema),
  categoryController.createCategory,
);

router.put(
  "/:id",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  validate(updateCategorySchema),
  categoryController.updateCategory,
);

router.delete(
  "/:id",
  authorize(ROLES.OWNER, ROLES.MANAGER),
  categoryController.deleteCategory,
);

export default router;
