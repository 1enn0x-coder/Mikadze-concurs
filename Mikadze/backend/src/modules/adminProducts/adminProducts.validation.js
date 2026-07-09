const { body, param } = require("express-validator");

const validateAdminProductId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Product ID must be a positive number.")
    .toInt(),
];

const validateAdminProductStatus = [
  body("is_active")
    .exists()
    .withMessage("is_active is required.")
    .bail()
    .isBoolean()
    .withMessage("is_active must be true or false.")
    .toBoolean(),
];

module.exports = {
  validateAdminProductId,
  validateAdminProductStatus,
};
