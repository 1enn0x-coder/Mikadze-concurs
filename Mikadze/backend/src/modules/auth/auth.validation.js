const { body } = require("express-validator");

const validateAdminLogin = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .bail()
    .isEmail()
    .withMessage("Enter a valid email address.")
    .bail()
    .toLowerCase(),

  body("password")
    .isString()
    .withMessage("Password must be text.")
    .bail()
    .notEmpty()
    .withMessage("Password is required."),
];

module.exports = {
  validateAdminLogin,
};
