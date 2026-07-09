const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const validateRequest = require("../../shared/validationMiddleware");

const {
  validateCategoryId,
  validateCategoryPayload,
  validateCategoryStatus,
} = require("./categories.validation");

const categoriesController = require("./categories.controller");

const router = express.Router();

router.get("/", protectAdmin, categoriesController.getAdminCategories);

router.post(
  "/",
  protectAdmin,
  validateCategoryPayload,
  validateRequest,
  categoriesController.createAdminCategory,
);

router.put(
  "/:id",
  protectAdmin,
  validateCategoryId,
  validateCategoryPayload,
  validateRequest,
  categoriesController.updateAdminCategory,
);

router.patch(
  "/:id/status",
  protectAdmin,
  validateCategoryId,
  validateCategoryStatus,
  validateRequest,
  categoriesController.updateAdminCategoryStatus,
);

router.delete(
  "/:id",
  protectAdmin,
  validateCategoryId,
  validateRequest,
  categoriesController.deleteAdminCategory,
);

module.exports = router;
