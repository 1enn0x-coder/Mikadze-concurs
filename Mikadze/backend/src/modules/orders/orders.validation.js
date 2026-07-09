const { body, param } = require("express-validator");

const validateTrackOrder = [
  body("order_number")
    .trim()
    .toUpperCase()
    .matches(/^MKD-\d{8}-[A-F0-9]{8}$/)
    .withMessage("Order number is invalid."),

  body("customer_phone")
    .trim()
    .notEmpty()
    .withMessage("Customer phone is required.")
    .bail()
    .isLength({ min: 5, max: 60 })
    .withMessage("Customer phone must be between 5 and 60 characters.")
    .bail()
    .matches(/^[+0-9\s().-]+$/)
    .withMessage("Customer phone contains invalid characters."),
];

const validateOrderConfirmationToken = [
  param("publicToken")
    .trim()
    .isLength({ min: 64, max: 64 })
    .withMessage("Order confirmation token format is invalid.")
    .bail()
    .matches(/^[a-f0-9]{64}$/)
    .withMessage("Order confirmation token format is invalid."),
];

module.exports = {
  validateTrackOrder,
  validateOrderConfirmationToken,
};
