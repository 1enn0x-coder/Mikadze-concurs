const { body, param } = require("express-validator");

const slugValidation = body("slug")
  .trim()
  .notEmpty()
  .withMessage("Collection slug is required.")
  .bail()
  .isLength({ max: 180 })
  .withMessage("Collection slug must be 180 characters or less.")
  .bail()
  .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .withMessage("Collection slug format is invalid.");

const nameEnValidation = body("name_en")
  .trim()
  .notEmpty()
  .withMessage("English collection name is required.")
  .bail()
  .isLength({ max: 180 })
  .withMessage("English collection name must be 180 characters or less.");

const nameKaValidation = body("name_ka")
  .trim()
  .notEmpty()
  .withMessage("Georgian collection name is required.")
  .bail()
  .isLength({ max: 180 })
  .withMessage("Georgian collection name must be 180 characters or less.");

const optionalShortTextValidation = (field, label, max = 500) =>
  body(field)
    .optional({ nullable: true })
    .trim()
    .isLength({ max })
    .withMessage(`${label} must be ${max} characters or less.`);

const optionalLongTextValidation = (field, label) =>
  body(field)
    .optional({ nullable: true })
    .trim()
    .isLength({ max: 10000 })
    .withMessage(`${label} must be 10000 characters or less.`);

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

const validateCollectionSlug = [
  param("slug")
    .trim()
    .notEmpty()
    .withMessage("Collection slug is required.")
    .bail()
    .isLength({ max: 180 })
    .withMessage("Collection slug must be 180 characters or less.")
    .bail()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage("Collection slug format is invalid."),
];

const validateCollectionId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Collection id must be a positive integer.")
    .toInt(),
];

const validateCreateCollection = [
  slugValidation,
  nameEnValidation,
  nameKaValidation,
  optionalShortTextValidation(
    "short_description_en",
    "English short description",
  ),
  optionalShortTextValidation(
    "short_description_ka",
    "Georgian short description",
  ),
  optionalLongTextValidation("story_en", "English story"),
  optionalLongTextValidation("story_ka", "Georgian story"),
  optionalShortTextValidation("cover_image_url", "Cover image URL", 1000),
  optionalBooleanValidation("is_active", "Active status"),
  optionalBooleanValidation("is_featured_home", "Featured home status"),
  optionalBooleanValidation("is_featured_nav", "Featured navigation status"),
  optionalSortOrderValidation,
];

const validateUpdateCollection = [
  ...validateCollectionId,
  ...validateCreateCollection,
];

module.exports = {
  validateCollectionSlug,
  validateCollectionId,
  validateCreateCollection,
  validateUpdateCollection,
};
