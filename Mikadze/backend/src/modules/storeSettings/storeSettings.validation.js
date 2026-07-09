const { body } = require("express-validator");

const validateStoreSettingsPayload = [
  body("store_name_en")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 160 })
    .withMessage("English store name must be 160 characters or less."),

  body("store_name_ka")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 160 })
    .withMessage("Georgian store name must be 160 characters or less."),

  body("phone")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 80 })
    .withMessage("Phone must be 80 characters or less."),

  body("email")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage("Enter a valid email address.")
    .bail()
    .isLength({ max: 255 })
    .withMessage("Email must be 255 characters or less."),

  body("address_en")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("English address must be 500 characters or less."),

  body("address_ka")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Georgian address must be 500 characters or less."),

  body("instagram_url")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isURL({ require_protocol: true, protocols: ["http", "https"] })
    .withMessage("Instagram URL must be a valid URL.")
    .bail()
    .isLength({ max: 1000 })
    .withMessage("Instagram URL must be 1000 characters or less."),

  body("facebook_url")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isURL({ require_protocol: true, protocols: ["http", "https"] })
    .withMessage("Facebook URL must be a valid URL.")
    .bail()
    .isLength({ max: 1000 })
    .withMessage("Facebook URL must be 1000 characters or less."),

  body("tiktok_url")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isURL({ require_protocol: true, protocols: ["http", "https"] })
    .withMessage("TikTok URL must be a valid URL.")
    .bail()
    .isLength({ max: 1000 })
    .withMessage("TikTok URL must be 1000 characters or less."),

  body("footer_text_en")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("English footer text must be 500 characters or less."),

  body("footer_text_ka")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Georgian footer text must be 500 characters or less."),
];

module.exports = {
  validateStoreSettingsPayload,
};
