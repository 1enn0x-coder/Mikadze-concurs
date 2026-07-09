const ApiError = require("../../shared/ApiError");
const collectionsRepository = require("./collections.repository");

function normalizeBoolean(value, fallback = false) {
  if (value === undefined || value === null) {
    return fallback ? 1 : 0;
  }

  return value ? 1 : 0;
}

function normalizeNullableString(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = String(value).trim();

  return trimmed === "" ? null : trimmed;
}

function normalizeSortOrder(value) {
  const numberValue = Number(value);

  if (!Number.isInteger(numberValue)) {
    return 0;
  }

  return numberValue;
}

function normalizeCollectionInput(body) {
  return {
    slug: String(body.slug || "")
      .trim()
      .toLowerCase(),
    name_en: String(body.name_en || "").trim(),
    name_ka: String(body.name_ka || "").trim(),
    short_description_en: normalizeNullableString(body.short_description_en),
    short_description_ka: normalizeNullableString(body.short_description_ka),
    story_en: normalizeNullableString(body.story_en),
    story_ka: normalizeNullableString(body.story_ka),
    cover_image_url: normalizeNullableString(body.cover_image_url),
    is_active: normalizeBoolean(body.is_active, true),
    is_featured_home: normalizeBoolean(body.is_featured_home, false),
    is_featured_nav: normalizeBoolean(body.is_featured_nav, false),
    sort_order: normalizeSortOrder(body.sort_order),
  };
}

function normalizeProductCard(product) {
  const totalStock = Number(product.total_stock || 0);

  return {
    ...product,
    price: Number(product.price || product.base_price || 0),
    base_price: Number(product.base_price || 0),
    total_stock: totalStock,
    is_available: totalStock > 0,
    is_sold_out: totalStock <= 0,
    main_image: product.main_image || "",
  };
}

function normalizeCollectionForResponse(collection) {
  return {
    ...collection,
    product_count: Number(collection.product_count || 0),
    is_active: Boolean(collection.is_active),
    is_featured_home: Boolean(collection.is_featured_home),
    is_featured_nav: Boolean(collection.is_featured_nav),
    sort_order: Number(collection.sort_order || 0),
  };
}

async function ensureSlugIsAvailable(slug, currentCollectionId = null) {
  const existing = await collectionsRepository.findCollectionBySlug(slug);

  if (!existing) {
    return;
  }

  if (
    currentCollectionId !== null &&
    Number(existing.id) === Number(currentCollectionId)
  ) {
    return;
  }

  throw new ApiError(409, "Collection slug already exists.");
}

async function getPublicCollections() {
  const collections = await collectionsRepository.findPublicCollections();

  return collections.map(normalizeCollectionForResponse);
}

async function getFeaturedNavCollections() {
  const collections = await collectionsRepository.findFeaturedNavCollections();

  return collections.map((collection) => ({
    ...collection,
    sort_order: Number(collection.sort_order || 0),
  }));
}

async function getPublicCollectionBySlug(slug) {
  const collection =
    await collectionsRepository.findPublicCollectionBySlug(slug);

  if (!collection) {
    throw new ApiError(404, "Collection not found.");
  }

  const products = await collectionsRepository.findPublicProductsByCollectionId(
    collection.id,
  );

  return {
    collection: normalizeCollectionForResponse(collection),
    products: products.map(normalizeProductCard),
  };
}

async function getAdminCollections() {
  const collections = await collectionsRepository.findAdminCollections();

  return collections.map(normalizeCollectionForResponse);
}

async function getAdminCollectionById(id) {
  const collection = await collectionsRepository.findAdminCollectionById(id);

  if (!collection) {
    throw new ApiError(404, "Collection not found.");
  }

  return normalizeCollectionForResponse(collection);
}

async function createAdminCollection(body) {
  const data = normalizeCollectionInput(body);

  await ensureSlugIsAvailable(data.slug);

  const collection = await collectionsRepository.createCollection(data);

  return normalizeCollectionForResponse(collection);
}

async function updateAdminCollection(id, body) {
  await getAdminCollectionById(id);

  const data = normalizeCollectionInput(body);

  await ensureSlugIsAvailable(data.slug, id);

  await collectionsRepository.updateCollection(id, data);

  return getAdminCollectionById(id);
}

async function deleteAdminCollection(id) {
  await getAdminCollectionById(id);

  await collectionsRepository.softDeleteCollection(id);

  return {
    id: Number(id),
    is_active: false,
    is_featured_home: false,
    is_featured_nav: false,
  };
}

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
