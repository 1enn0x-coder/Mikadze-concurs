const express = require("express");

const validateRequest = require("../../shared/validationMiddleware");

const {
  validateProductListQuery,
  validateProductSlug,
} = require("./catalog.validation");

const catalogController = require("./catalog.controller");

const router = express.Router();

router.get("/categories", catalogController.getCategories);

router.get("/products/colors", catalogController.getProductColors);

router.get(
  "/products",
  validateProductListQuery,
  validateRequest,
  catalogController.getProducts,
);

router.get(
  "/products/:slug",
  validateProductSlug,
  validateRequest,
  catalogController.getProductBySlug,
);

module.exports = router;
