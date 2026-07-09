const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const validateRequest = require("../../shared/validationMiddleware");

const {
  validateAdminProductId,
  validateAdminProductStatus,
} = require("./adminProducts.validation");

const adminProductsController = require("./adminProducts.controller");

const router = express.Router();

router.get("/", protectAdmin, adminProductsController.getAdminProducts);

router.post("/", protectAdmin, adminProductsController.createAdminProduct);

router.get(
  "/:id",
  protectAdmin,
  validateAdminProductId,
  validateRequest,
  adminProductsController.getAdminProductById,
);

router.put(
  "/:id",
  protectAdmin,
  validateAdminProductId,
  validateRequest,
  adminProductsController.updateAdminProduct,
);

router.patch(
  "/:id/status",
  protectAdmin,
  validateAdminProductId,
  validateAdminProductStatus,
  validateRequest,
  adminProductsController.updateAdminProductStatus,
);

router.delete(
  "/:id",
  protectAdmin,
  validateAdminProductId,
  validateRequest,
  adminProductsController.deleteAdminProduct,
);

module.exports = router;
