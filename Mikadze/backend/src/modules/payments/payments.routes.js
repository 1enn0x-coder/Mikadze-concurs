const express = require("express");

const validateRequest = require("../../shared/validationMiddleware");
const paymentsController = require("./payments.controller");
const {
  validateStartDemoPayment,
  validateProviderPaymentId,
  validateDeclineDemoPayment,
  validateSucceedDemoPayment,
} = require("./payments.validation");

const router = express.Router();

router.post(
  "/demo/start",
  validateStartDemoPayment,
  validateRequest,
  paymentsController.startDemoPayment,
);

router.post(
  "/demo/decline",
  validateDeclineDemoPayment,
  validateRequest,
  paymentsController.declineDemoPayment,
);

router.post(
  "/demo/success",
  validateSucceedDemoPayment,
  validateRequest,
  paymentsController.succeedDemoPayment,
);

router.get(
  "/:providerPaymentId",
  validateProviderPaymentId,
  validateRequest,
  paymentsController.getPaymentAttemptByProviderPaymentId,
);

module.exports = router;
