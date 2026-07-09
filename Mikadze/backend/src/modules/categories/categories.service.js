const ApiError = require("../../shared/ApiError");
const categoriesRepository = require("./categories.repository");

function cleanString(value) {
  return String(value || "").trim();
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeCategoryPayload(body) {
  const nameEn = cleanString(body.name_en);
  const nameKa = cleanString(body.name_ka);

  const requestedSlug = cleanString(body.slug);
  const slug = requestedSlug ? slugify(requestedSlug) : slugify(nameEn);

  if (!slug) {
    throw new ApiError(
      400,
      "Category slug could not be generated. Use English letters or numbers.",
    );
  }

  return {
    slug,
    name_en: nameEn,
    name_ka: nameKa,
    is_active: body.is_active === undefined ? 1 : body.is_active ? 1 : 0,
    sort_order: Number.isInteger(body.sort_order) ? body.sort_order : 0,
  };
}

async function getAdminCategories() {
  return categoriesRepository.findAllAdminCategories();
}

async function createAdminCategory(body) {
  const category = normalizeCategoryPayload(body);

  const existingCategory = await categoriesRepository.findCategoryBySlug(
    category.slug,
  );

  if (existingCategory) {
    throw new ApiError(400, "Category slug already exists.");
  }

  const categoryId = await categoriesRepository.createCategory(category);

  return categoriesRepository.findCategoryById(categoryId);
}

async function updateAdminCategory(categoryId, body) {
  const existingCategory =
    await categoriesRepository.findCategoryById(categoryId);

  if (!existingCategory) {
    throw new ApiError(404, "Category not found.");
  }

  const category = normalizeCategoryPayload(body);

  const duplicateCategory = await categoriesRepository.findCategoryBySlug(
    category.slug,
    categoryId,
  );

  if (duplicateCategory) {
    throw new ApiError(400, "Category slug already exists.");
  }

  await categoriesRepository.updateCategory(categoryId, category);

  return categoriesRepository.findCategoryById(categoryId);
}

async function updateAdminCategoryStatus(categoryId, isActive) {
  const existingCategory =
    await categoriesRepository.findCategoryById(categoryId);

  if (!existingCategory) {
    throw new ApiError(404, "Category not found.");
  }

  await categoriesRepository.updateCategoryStatus(categoryId, isActive ? 1 : 0);

  return {
    message: isActive
      ? "Category activated successfully."
      : "Category deactivated successfully.",
  };
}

async function deleteAdminCategory(categoryId) {
  const existingCategory =
    await categoriesRepository.findCategoryById(categoryId);

  if (!existingCategory) {
    throw new ApiError(404, "Category not found.");
  }

  const productCount =
    await categoriesRepository.countProductsInCategory(categoryId);

  if (productCount > 0) {
    throw new ApiError(
      409,
      "Category cannot be deleted because it has products. Deactivate it instead.",
    );
  }

  await categoriesRepository.deleteCategory(categoryId);

  return {
    message: "Category deleted successfully.",
  };
}

module.exports = {
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  updateAdminCategoryStatus,
  deleteAdminCategory,
};
