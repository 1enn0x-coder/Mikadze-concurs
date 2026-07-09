const asyncHandler = require("../../shared/asyncHandler");
const categoriesService = require("./categories.service");

const getAdminCategories = asyncHandler(async (req, res) => {
  const categories = await categoriesService.getAdminCategories();

  return res.status(200).json({
    success: true,
    categories,
  });
});

const createAdminCategory = asyncHandler(async (req, res) => {
  const category = await categoriesService.createAdminCategory(req.body);

  return res.status(201).json({
    success: true,
    message: "Category created successfully.",
    category,
  });
});

const updateAdminCategory = asyncHandler(async (req, res) => {
  const category = await categoriesService.updateAdminCategory(
    req.params.id,
    req.body,
  );

  return res.status(200).json({
    success: true,
    message: "Category updated successfully.",
    category,
  });
});

const updateAdminCategoryStatus = asyncHandler(async (req, res) => {
  const result = await categoriesService.updateAdminCategoryStatus(
    req.params.id,
    req.body.is_active,
  );

  return res.status(200).json({
    success: true,
    message: result.message,
  });
});

const deleteAdminCategory = asyncHandler(async (req, res) => {
  const result = await categoriesService.deleteAdminCategory(req.params.id);

  return res.status(200).json({
    success: true,
    message: result.message,
  });
});

module.exports = {
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  updateAdminCategoryStatus,
  deleteAdminCategory,
};
