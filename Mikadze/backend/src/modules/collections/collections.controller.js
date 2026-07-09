const asyncHandler = require("../../shared/asyncHandler");
const collectionsService = require("./collections.service");

const getPublicCollections = asyncHandler(async (req, res) => {
  const collections = await collectionsService.getPublicCollections();

  return res.status(200).json({
    success: true,
    count: collections.length,
    collections,
  });
});

const getFeaturedNavCollections = asyncHandler(async (req, res) => {
  const collections = await collectionsService.getFeaturedNavCollections();

  return res.status(200).json({
    success: true,
    count: collections.length,
    collections,
  });
});

const getPublicCollectionBySlug = asyncHandler(async (req, res) => {
  const result = await collectionsService.getPublicCollectionBySlug(
    req.params.slug,
  );

  return res.status(200).json({
    success: true,
    collection: result.collection,
    products: result.products,
  });
});

const getAdminCollections = asyncHandler(async (req, res) => {
  const collections = await collectionsService.getAdminCollections();

  return res.status(200).json({
    success: true,
    count: collections.length,
    collections,
  });
});

const getAdminCollectionById = asyncHandler(async (req, res) => {
  const collection = await collectionsService.getAdminCollectionById(
    req.params.id,
  );

  return res.status(200).json({
    success: true,
    collection,
  });
});

const createAdminCollection = asyncHandler(async (req, res) => {
  const collection = await collectionsService.createAdminCollection(req.body);

  return res.status(201).json({
    success: true,
    message: "Collection created successfully.",
    collection,
  });
});

const updateAdminCollection = asyncHandler(async (req, res) => {
  const collection = await collectionsService.updateAdminCollection(
    req.params.id,
    req.body,
  );

  return res.status(200).json({
    success: true,
    message: "Collection updated successfully.",
    collection,
  });
});

const deleteAdminCollection = asyncHandler(async (req, res) => {
  const result = await collectionsService.deleteAdminCollection(req.params.id);

  return res.status(200).json({
    success: true,
    message: "Collection deactivated successfully.",
    collection: result,
  });
});

module.exports = {
  getPublicCollections,
  getFeaturedNavCollections,
  getPublicCollectionBySlug,

  getAdminCollections,
  getAdminCollectionById,
  createAdminCollection,
  updateAdminCollection,
  deleteAdminCollection,
};
