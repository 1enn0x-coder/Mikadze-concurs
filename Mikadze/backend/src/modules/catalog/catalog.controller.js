const asyncHandler = require("../../shared/asyncHandler");
const catalogService = require("./catalog.service");

const getCategories = asyncHandler(async (req, res) => {
  const categories = await catalogService.getPublicCategories();

  return res.status(200).json({
    success: true,
    categories,
  });
});

const getProductColors = asyncHandler(async (req, res) => {
  const result = await catalogService.getPublicProductColors();

  return res.status(200).json({
    success: true,
    colors: result.colors,
    color_options: result.color_options,
  });
});

const getProducts = asyncHandler(async (req, res) => {
  const products = await catalogService.getPublicProducts(req.query);

  return res.status(200).json({
    success: true,
    count: products.length,
    products,
  });
});

const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await catalogService.getPublicProductBySlug(req.params.slug);

  return res.status(200).json({
    success: true,
    product,
  });
});

module.exports = {
  getCategories,
  getProductColors,
  getProducts,
  getProductBySlug,
};
