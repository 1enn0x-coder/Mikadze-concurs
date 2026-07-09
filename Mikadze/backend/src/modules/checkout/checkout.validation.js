const { body, param } = require("express-validator");

const validateCheckoutToken = [
  param("token")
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

const validateCreateCheckout = [
  body("customer_name")
    .trim()
    .notEmpty()
    .withMessage("Customer name is required.")
    .bail()
    .isLength({ max: 160 })
    .withMessage("Customer name must be 160 characters or less."),

  body("customer_phone")
    .trim()
    .notEmpty()
    .withMessage("Customer phone is required.")
    .bail()
    .isLength({ max: 60 })
    .withMessage("Customer phone must be 60 characters or less."),

  body("customer_email")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage("Customer email must be valid.")
    .bail()
    .isLength({ max: 255 })
    .withMessage("Customer email must be 255 characters or less."),

  body("customer_language")
    .optional()
    .isIn(["en", "ka"])
    .withMessage("Customer language must be en or ka."),

  body("shipping_city")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 120 })
    .withMessage("Shipping city must be 120 characters or less."),

  body("shipping_address")
    .trim()
    .notEmpty()
    .withMessage("Shipping address is required.")
    .bail()
    .isLength({ max: 500 })
    .withMessage("Shipping address must be 500 characters or less."),

  body("customer_note")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 2000 })
    .withMessage("Customer note must be 2000 characters or less."),

  body("delivery_option_id")
    .isInt({ min: 1 })
    .withMessage("Delivery option id must be a positive integer.")
    .toInt(),

  body("items")
    .isArray({ min: 1, max: 50 })
    .withMessage("Checkout items must be an array with 1 to 50 items."),

  body("items.*.variant_id")
    .isInt({ min: 1 })
    .withMessage("Each item variant_id must be a positive integer.")
    .toInt(),

  body("items.*.quantity")
    .isInt({ min: 1, max: 99 })
    .withMessage("Each item quantity must be between 1 and 99.")
    .toInt(),
];

module.exports = {
  validateCheckoutToken,
  validateCreateCheckout,
};
