const express = require("express");

const { checkoutCreateLimiter } = require("../../shared/rateLimiters");

const validateRequest = require("../../shared/validationMiddleware");
const checkoutController = require("./checkout.controller");
const {
  validateCheckoutToken,
  validateCreateCheckout,
} = require("./checkout.validation");

const router = express.Router();

router.post(
  "/",
  checkoutCreateLimiter,
  validateCreateCheckout,
  validateRequest,
  checkoutController.createCheckoutSession,
);

router.get(
  "/:token",
  validateCheckoutToken,
  validateRequest,
  checkoutController.getCheckoutSessionByToken,
);

module.exports = router;
