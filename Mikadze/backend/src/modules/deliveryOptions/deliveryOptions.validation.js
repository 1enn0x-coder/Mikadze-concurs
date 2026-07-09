const { body, param } = require("express-validator");

const validateDeliveryOptionId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Delivery option id must be a positive integer.")
    .toInt(),
];

const nameEnValidation = body("name_en")
  .trim()
  .notEmpty()
  .withMessage("English delivery option name is required.")
  .bail()
  .isLength({ max: 120 })
  .withMessage("English delivery option name must be 120 characters or less.");

const nameKaValidation = body("name_ka")
  .trim()
  .notEmpty()
  .withMessage("Georgian delivery option name is required.")
  .bail()
  .isLength({ max: 120 })
  .withMessage("Georgian delivery option name must be 120 characters or less.");

const optionalDescriptionValidation = (field, label) =>
  body(field)
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage(`${label} must be 500 characters or less.`);

const priceGelValidation = body("price_gel")
  .notEmpty()
  .withMessage("Delivery price is required.")
  .bail()
  .isFloat({ min: 0, max: 999999 })
  .withMessage("Delivery price must be between 0 and 999999.")
  .toFloat();

const optionalBooleanValidation = (field, label) =>
  body(field)
    .optional()
    .isBoolean()
    .withMessage(`${label} must be true or false.`)
    .toBoolean();

const optionalSortOrderValidation = body("sort_order")
  .optional()
  .isInt({ min: -100000, max: 100000 })
  .withMessage("Sort order must be an integer between -100000 and 100000.")
  .toInt();

const validateCreateDeliveryOption = [
  nameEnValidation,
  nameKaValidation,
  optionalDescriptionValidation("description_en", "English description"),
  optionalDescriptionValidation("description_ka", "Georgian description"),
  priceGelValidation,
  optionalBooleanValidation("is_active", "Active status"),
  optionalSortOrderValidation,
];

const validateUpdateDeliveryOption = [
  ...validateDeliveryOptionId,
  ...validateCreateDeliveryOption,
];

module.exports = {
  validateDeliveryOptionId,
  validateCreateDeliveryOption,
  validateUpdateDeliveryOption,
};
