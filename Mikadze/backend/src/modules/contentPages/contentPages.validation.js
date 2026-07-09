const { body, param } = require("express-validator");

const validateContentPageId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Content page ID must be a positive number.")
    .toInt(),
];

const validateContentPageSlug = [
  param("slug")
    .trim()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage("Invalid page slug."),
];

const validateContentPagePayload = [
  body("title_en")
    .trim()
    .notEmpty()
    .withMessage("English title is required.")
    .bail()
    .isLength({ max: 255 })
    .withMessage("English title must be 255 characters or less."),

  body("title_ka")
    .trim()
    .notEmpty()
    .withMessage("Georgian title is required.")
    .bail()
    .isLength({ max: 255 })
    .withMessage("Georgian title must be 255 characters or less."),

  body("body_en")
    .trim()
    .notEmpty()
    .withMessage("English body is required."),

  body("body_ka")
    .trim()
    .notEmpty()
    .withMessage("Georgian body is required."),

  body("meta_title_en")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 255 })
    .withMessage("English meta title must be 255 characters or less."),

  body("meta_title_ka")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 255 })
    .withMessage("Georgian meta title must be 255 characters or less."),

  body("meta_description_en")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("English meta description must be 500 characters or less."),

  body("meta_description_ka")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Georgian meta description must be 500 characters or less."),

  body("is_published")
    .optional()
    .isBoolean()
    .withMessage("is_published must be true or false.")
    .toBoolean(),

  body("show_in_footer")
    .optional()
    .isBoolean()
    .withMessage("show_in_footer must be true or false.")
    .toBoolean(),

  body("show_in_menu")
    .optional()
    .isBoolean()
    .withMessage("show_in_menu must be true or false.")
    .toBoolean(),

  body("show_in_checkout")
    .optional()
    .isBoolean()
    .withMessage("show_in_checkout must be true or false.")
    .toBoolean(),

  body("requires_owner_review")
    .optional()
    .isBoolean()
    .withMessage("requires_owner_review must be true or false.")
    .toBoolean(),

  body("sort_order")
    .optional()
    .isInt({ min: 0, max: 10000 })
    .withMessage("sort_order must be a whole number between 0 and 10000.")
    .toInt(),
];

module.exports = {
  validateContentPageId,
  validateContentPageSlug,
  validateContentPagePayload,
};
