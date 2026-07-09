const { param, query } = require("express-validator");

const optionalSlugQuery = (field, label) =>
  query(field)
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 180 })
    .withMessage(`${label} filter is too long.`)
    .bail()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage(`${label} filter format is invalid.`);

const validateProductListQuery = [
  optionalSlugQuery("category", "Category"),

  optionalSlugQuery("collection", "Collection"),

  query("color")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 160 })
    .withMessage("Color filter is too long."),

  query("search")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 160 })
    .withMessage("Search text is too long."),

  query("sort")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isIn(["newest", "price_asc", "price_desc", "name_asc"])
    .withMessage("Invalid sort option."),
];

const validateProductSlug = [
  param("slug")
    .trim()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .withMessage("Invalid product slug."),
];

module.exports = {
  validateProductListQuery,
  validateProductSlug,
};
