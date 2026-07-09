const asyncHandler = require("../../shared/asyncHandler");
const adminProductsService = require("./adminProducts.service");

const getAdminProducts = asyncHandler(async (req, res) => {
  const products = await adminProductsService.getAdminProducts();

  return res.status(200).json({
    success: true,
    products,
  });
});

const getAdminProductById = asyncHandler(async (req, res) => {
  const product = await adminProductsService.getAdminProductById(req.params.id);

  return res.status(200).json({
    success: true,
    product,
  });
});

const createAdminProduct = asyncHandler(async (req, res) => {
  const result = await adminProductsService.createAdminProduct(req.body);

  return res.status(201).json({
    success: true,
    message: result.message,
    productId: result.productId,
  });
});

const updateAdminProduct = asyncHandler(async (req, res) => {
  const result = await adminProductsService.updateAdminProduct(
    req.params.id,
    req.body,
  );

  return res.status(200).json({
    success: true,
    message: result.message,
  });
});

const updateAdminProductStatus = asyncHandler(async (req, res) => {
  const result = await adminProductsService.updateAdminProductStatus(
    req.params.id,
    req.body.is_active,
  );

  return res.status(200).json({
    success: true,
    message: result.message,
  });
});

const deleteAdminProduct = asyncHandler(async (req, res) => {
  const result = await adminProductsService.deleteAdminProduct(req.params.id);

  return res.status(200).json({
    success: true,
    message: result.message,
  });
});

module.exports = {
  getAdminProducts,
  getAdminProductById,
  createAdminProduct,
  updateAdminProduct,
  updateAdminProductStatus,
  deleteAdminProduct,
};
