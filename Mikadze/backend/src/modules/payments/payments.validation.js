const { body, param } = require("express-validator");

const providerPaymentIdPattern = /^demo_pay_\d{13}_[a-f0-9]{24}$/;

const validateStartDemoPayment = [
  body("checkout_token")
    .trim()
    .notEmpty()
    .withMessage("Checkout token is required.")
    .bail()
    .isLength({ min: 64, max: 64 })
    .withMessage("Checkout token format is invalid.")
    .bail()
    .matches(/^[a-f0-9]{64}$/)
    .withMessage("Checkout token format is invalid."),
];

const validateProviderPaymentId = [
  param("providerPaymentId")
    .trim()
    .notEmpty()
    .withMessage("Provider payment id is required.")
    .bail()
    .isLength({ max: 120 })
    .withMessage("Provider payment id is too long.")
    .bail()
    .matches(providerPaymentIdPattern)
    .withMessage("Provider payment id format is invalid."),
];

const validateDeclineDemoPayment = [
  body("provider_payment_id")
    .trim()
    .notEmpty()
    .withMessage("Provider payment id is required.")
    .bail()
    .isLength({ max: 120 })
    .withMessage("Provider payment id is too long.")
    .bail()
    .matches(providerPaymentIdPattern)
    .withMessage("Provider payment id format is invalid."),
];

const validateSucceedDemoPayment = [
  body("provider_payment_id")
    .trim()
    .notEmpty()
    .withMessage("Provider payment id is required.")
    .bail()
    .isLength({ max: 120 })
    .withMessage("Provider payment id is too long.")
    .bail()
    .matches(providerPaymentIdPattern)
    .withMessage("Provider payment id format is invalid."),
];

module.exports = {
  validateStartDemoPayment,
  validateProviderPaymentId,
  validateDeclineDemoPayment,
  validateSucceedDemoPayment,
};
