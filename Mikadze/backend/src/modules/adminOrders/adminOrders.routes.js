const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const validateRequest = require("../../shared/validationMiddleware");

const {
  validateAdminOrderId,
  validateAdminOrdersQuery,
  validateAdminOrderStatusPayload,
} = require("./adminOrders.validation");

const adminOrdersController = require("./adminOrders.controller");

const router = express.Router();

router.get(
  "/",
  protectAdmin,
  validateAdminOrdersQuery,
  validateRequest,
  adminOrdersController.getAdminOrders,
);

router.get(
  "/:id",
  protectAdmin,
  validateAdminOrderId,
  validateRequest,
  adminOrdersController.getAdminOrderById,
);

router.patch(
  "/:id/status",
  protectAdmin,
  validateAdminOrderId,
  validateAdminOrderStatusPayload,
  validateRequest,
  adminOrdersController.updateAdminOrderStatus,
);

module.exports = router;
