const express = require("express");

const { orderTrackingLimiter } = require("../../shared/rateLimiters");

const validateRequest = require("../../shared/validationMiddleware");
const ordersController = require("./orders.controller");
const {
  validateTrackOrder,
  validateOrderConfirmationToken,
} = require("./orders.validation");

const router = express.Router();

router.post(
  "/track",
  orderTrackingLimiter,
  validateTrackOrder,
  validateRequest,
  ordersController.trackOrder,
);

router.get(
  "/confirmation/:publicToken",
  validateOrderConfirmationToken,
  validateRequest,
  ordersController.getOrderConfirmation,
);

module.exports = router;
