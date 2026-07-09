const { body, param } = require("express-validator");

const validateCategoryId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Category ID must be a positive number.")
    .toInt(),
];

const validateCategoryPayload = [
  body("name_en")
    .trim()
    .notEmpty()
    .withMessage("English category name is required.")
    .bail()
    .isLength({ max: 160 })
    .withMessage("English category name must be 160 characters or less."),

  body("name_ka")
    .trim()
    .notEmpty()
    .withMessage("Georgian category name is required.")
    .bail()
    .isLength({ max: 160 })
    .withMessage("Georgian category name must be 160 characters or less."),

  body("slug")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 160 })
    .withMessage("Category slug must be 160 characters or less."),

  body("is_active")
    .optional()
    .isBoolean()
    .withMessage("is_active must be true or false.")
    .toBoolean(),

  body("sort_order")
    .optional()
    .isInt()
    .withMessage("sort_order must be a number.")
    .toInt(),
];

const validateCategoryStatus = [
  body("is_active")
    .exists()
    .withMessage("is_active is required.")
    .bail()
    .isBoolean()
    .withMessage("is_active must be true or false.")
    .toBoolean(),
];

module.exports = {
  validateCategoryId,
  validateCategoryPayload,
  validateCategoryStatus,
};
