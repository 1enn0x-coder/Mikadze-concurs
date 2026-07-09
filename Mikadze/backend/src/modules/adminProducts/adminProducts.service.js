const ApiError = require("../../shared/ApiError");
const adminProductsRepository = require("./adminProducts.repository");

const GENERAL_IMAGE_VALUE = "__GENERAL__";

const MAX_PRODUCT_NAME_LENGTH = 255;
const MAX_SLUG_LENGTH = 180;
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_IMAGE_URL_LENGTH = 1000;
const MAX_COLOR_LENGTH = 80;
const MAX_COLOR_NAME_LENGTH = 120;
const MAX_SIZE_LENGTH = 50;
const MAX_IMAGES = 30;
const MAX_VARIANTS = 100;
const MAX_PRICE = 999999;
const MAX_STOCK = 999999;

function toBoolean(value) {
  return value === true || Number(value) === 1 || value === "true";
}

function parseBooleanNumber(value, fallback = 0, fieldName = "Value") {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (value === true || value === 1) {
    return 1;
  }

  if (value === false || value === 0) {
    return 0;
  }

  if (typeof value === "string") {
    const normalizedValue = value.trim().toLowerCase();

    if (normalizedValue === "true" || normalizedValue === "1") {
      return 1;
    }

    if (normalizedValue === "false" || normalizedValue === "0") {
      return 0;
    }
  }

  throw new ApiError(400, `${fieldName} must be true or false.`);
}

function normalizeMoney(value) {
  return Number(value || 0);
}

function normalizeKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function normalizeColorKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parsePositiveInteger(value) {
  const number = Number(value);

  if (!Number.isInteger(number) || number <= 0) {
    return null;
  }

  return number;
}

function parseOptionalPositiveInteger(value, fieldName) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  if (!Number.isInteger(number) || number <= 0) {
    throw new ApiError(400, `${fieldName} must be a positive integer.`);
  }

  return number;
}

function isValidNumericInput(value) {
  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (typeof value !== "string") {
    return false;
  }

  const cleanedValue = value.trim();

  if (!cleanedValue) {
    return false;
  }

  return /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleanedValue);
}

function parseNonNegativeInteger(value) {
  if (!isValidNumericInput(value)) {
    return null;
  }

  const number = Number(value);

  if (!Number.isInteger(number) || number < 0) {
    return null;
  }

  return number;
}

function parseNonNegativePrice(value) {
  if (!isValidNumericInput(value)) {
    return null;
  }

  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    return null;
  }

  return Number(number.toFixed(2));
}

function parseSortOrder(value, fallback = 0) {
  const number = Number(value);

  return Number.isInteger(number) ? number : fallback;
}

function cleanOptionalString(value, maxLength, fieldName) {
  const cleaned = String(value || "").trim();

  if (cleaned.length > maxLength) {
    throw new ApiError(400, `${fieldName} is too long.`);
  }

  return cleaned || null;
}

function normalizeImageType(
  value,
  fallbackIsCover = 0,
  fieldName = "Image type",
) {
  if (value === undefined || value === null || value === "") {
    return fallbackIsCover ? "card_cover" : "standard";
  }

  if (typeof value !== "string") {
    throw new ApiError(400, `${fieldName} must be text.`);
  }

  const raw = value.trim().toLowerCase();

  if (raw === "standard" || raw === "card_cover") {
    return raw;
  }

  throw new ApiError(
    400,
    `${fieldName} must be either standard or card_cover.`,
  );
}

function normalizeImageColor(value) {
  if (!value || value === GENERAL_IMAGE_VALUE || value === "all") {
    return "all";
  }

  const colorKey = normalizeColorKey(value);

  return colorKey || "all";
}

function isAllowedImageUrl(value) {
  const imageUrl = String(value || "").trim();

  if (!imageUrl) {
    return false;
  }

  if (imageUrl.length > MAX_IMAGE_URL_LENGTH) {
    return false;
  }

  if (!imageUrl.startsWith("/uploads/products/")) {
    return false;
  }

  if (imageUrl.includes("..")) {
    return false;
  }

  const cleanUrl = imageUrl.split("?")[0].toLowerCase();

  return /\.(jpg|jpeg|png|webp)$/.test(cleanUrl);
}

function normalizeImageEntries(images = []) {
  if (!Array.isArray(images)) {
    throw new ApiError(400, "Images must be an array.");
  }

  if (images.length > MAX_IMAGES) {
    throw new ApiError(400, `Maximum ${MAX_IMAGES} images are allowed.`);
  }

  const normalizedImages = images.map((image, index) => {
    if (typeof image === "string") {
      const url = image.trim();

      if (!url) {
        throw new ApiError(400, `Image ${index + 1}: URL is required.`);
      }

      return {
        url,
        image_type: "standard",
        color_key: "all",
        alt_text_en: null,
        alt_text_ka: null,
        sort_order: index + 1,
        is_active: 1,
      };
    }

    if (!image || typeof image !== "object" || Array.isArray(image)) {
      throw new ApiError(400, `Image ${index + 1}: invalid image data.`);
    }

    const url = String(image.url || image.image_url || "").trim();

    if (!url) {
      throw new ApiError(400, `Image ${index + 1}: URL is required.`);
    }

    const fallbackIsCover = parseBooleanNumber(
      image.is_cover,
      0,
      `Image ${index + 1}: is_cover`,
    );

    const imageType = normalizeImageType(
      image.image_type,
      fallbackIsCover,
      `Image ${index + 1}: image_type`,
    );

    const colorKey = normalizeImageColor(
      image.color_key || image.color || "all",
    );

    return {
      id: parsePositiveInteger(image.id),
      url,
      image_type: imageType,
      color_key: colorKey,
      alt_text_en: cleanOptionalString(
        image.alt_text_en,
        255,
        `Image ${index + 1}: English alt text`,
      ),
      alt_text_ka: cleanOptionalString(
        image.alt_text_ka,
        255,
        `Image ${index + 1}: Georgian alt text`,
      ),
      sort_order:
        Number.isInteger(Number(image.sort_order)) &&
        Number(image.sort_order) > 0
          ? Number(image.sort_order)
          : index + 1,
      is_active: parseBooleanNumber(
        image.is_active,
        1,
        `Image ${index + 1}: is_active`,
      ),
    };
  });

  if (normalizedImages.length === 0) {
    throw new ApiError(400, "At least one image is required.");
  }

  normalizedImages.forEach((image, index) => {
    if (!isAllowedImageUrl(image.url)) {
      throw new ApiError(
        400,
        `Image ${index + 1}: image must be a local /uploads/products JPG, PNG, or WEBP path.`,
      );
    }

    if (image.color_key && image.color_key.length > MAX_COLOR_LENGTH) {
      throw new ApiError(
        400,
        `Image ${index + 1}: color assignment is too long.`,
      );
    }
  });

  const hasStandardImage = normalizedImages.some(
    (image) => image.image_type === "standard",
  );

  if (!hasStandardImage) {
    throw new ApiError(
      400,
      "Product Details needs at least one Standard image. A product cannot have only Card Covers.",
    );
  }

  const coverScopeCounts = new Map();

  normalizedImages
    .filter((image) => image.image_type === "card_cover")
    .forEach((image) => {
      const scope = normalizeKey(image.color_key || "all");

      coverScopeCounts.set(scope, (coverScopeCounts.get(scope) || 0) + 1);
    });

  const duplicateCoverScope = Array.from(coverScopeCounts.entries()).find(
    ([, count]) => count > 1,
  );

  if (duplicateCoverScope) {
    throw new ApiError(
      400,
      "Only one Card Cover is allowed per color assignment.",
    );
  }

  return normalizedImages;
}

function normalizeVariantEntries(variants = []) {
  if (!Array.isArray(variants)) {
    throw new ApiError(400, "Variants must be an array.");
  }

  if (variants.length === 0) {
    throw new ApiError(400, "At least one variant is required.");
  }

  if (variants.length > MAX_VARIANTS) {
    throw new ApiError(400, `Maximum ${MAX_VARIANTS} variants are allowed.`);
  }

  const seenVariantKeys = new Set();
  const colorDefinitions = new Map();

  return variants.map((variant, index) => {
    if (!variant || typeof variant !== "object" || Array.isArray(variant)) {
      throw new ApiError(400, `Variant ${index + 1}: invalid variant data.`);
    }

    const colorNameEn = String(
      variant.color_name_en || variant.color || variant.color_key || "",
    ).trim();

    const colorNameKa = String(
      variant.color_name_ka || variant.color || variant.color_key || "",
    ).trim();

    const colorKey = normalizeColorKey(
      variant.color_key || colorNameEn || colorNameKa,
    );

    const rawColorHex = String(variant.color_hex || "").trim();

    const colorHex = rawColorHex ? rawColorHex.toUpperCase() : null;

    if (colorHex && !/^#[0-9A-F]{6}$/.test(colorHex)) {
      throw new ApiError(
        400,
        `Variant ${index + 1}: color_hex must use format #RRGGBB, for example #000000.`,
      );
    }

    const size = String(variant.size || "").trim();

    const price = parseNonNegativePrice(variant.price);

    const stockQuantity = parseNonNegativeInteger(
      variant.stock_quantity ?? variant.stock,
    );

    if (!colorKey) {
      throw new ApiError(
        400,
        `Variant ${index + 1}: color key is required. Use English color text, for example "black".`,
      );
    }

    if (!colorNameEn) {
      throw new ApiError(
        400,
        `Variant ${index + 1}: English color name is required.`,
      );
    }

    if (!colorNameKa) {
      throw new ApiError(
        400,
        `Variant ${index + 1}: Georgian color name is required.`,
      );
    }

    if (colorKey.length > MAX_COLOR_LENGTH) {
      throw new ApiError(400, `Variant ${index + 1}: color key is too long.`);
    }

    if (
      colorNameEn.length > MAX_COLOR_NAME_LENGTH ||
      colorNameKa.length > MAX_COLOR_NAME_LENGTH
    ) {
      throw new ApiError(400, `Variant ${index + 1}: color name is too long.`);
    }

    if (!size) {
      throw new ApiError(400, `Variant ${index + 1}: size is required.`);
    }

    if (size.length > MAX_SIZE_LENGTH) {
      throw new ApiError(400, `Variant ${index + 1}: size is too long.`);
    }

    if (price === null || price > MAX_PRICE) {
      throw new ApiError(
        400,
        `Variant ${index + 1}: price must be between 0 and ${MAX_PRICE}.`,
      );
    }

    if (stockQuantity === null || stockQuantity > MAX_STOCK) {
      throw new ApiError(
        400,
        `Variant ${index + 1}: stock must be an integer between 0 and ${MAX_STOCK}.`,
      );
    }

    const existingColorDefinition = colorDefinitions.get(colorKey);

    const currentColorDefinition = {
      color_name_en: colorNameEn,
      color_name_ka: colorNameKa,
      color_hex: colorHex,
    };

    if (existingColorDefinition) {
      const definitionsDoNotMatch =
        existingColorDefinition.color_name_en !== colorNameEn ||
        existingColorDefinition.color_name_ka !== colorNameKa ||
        existingColorDefinition.color_hex !== colorHex;

      if (definitionsDoNotMatch) {
        throw new ApiError(
          400,
          `Variant ${index + 1}: all variants using color_key "${colorKey}" must use the same color names and color_hex.`,
        );
      }
    } else {
      colorDefinitions.set(colorKey, currentColorDefinition);
    }

    const variantKey = `${normalizeKey(colorKey)}__` + `${normalizeKey(size)}`;

    if (seenVariantKeys.has(variantKey)) {
      throw new ApiError(
        400,
        `Duplicate variant combination found: ${colorNameEn} / ${size}.`,
      );
    }

    seenVariantKeys.add(variantKey);

    return {
      id: parsePositiveInteger(variant.id),
      color_key: colorKey,
      color_name_en: colorNameEn,
      color_name_ka: colorNameKa,
      color_hex: colorHex,
      size,
      price,
      stock_quantity: stockQuantity,
      is_active: parseBooleanNumber(
        variant.is_active,
        1,
        `Variant ${index + 1}: is_active`,
      ),
    };
  });
}

async function validateProductPayload(payload, options = {}) {
  const productIdToExclude = options.productIdToExclude || null;

  const categoryId = parsePositiveInteger(payload.category_id);

  const collectionId = parseOptionalPositiveInteger(
    payload.collection_id,
    "Collection",
  );

  const nameEn = String(payload.name_en || payload.name || "").trim();

  const nameKa = String(payload.name_ka || payload.name || "").trim();

  const slug = String(payload.slug || "").trim();

  const descriptionEn = String(
    payload.description_en || payload.description || "",
  ).trim();

  const descriptionKa = String(
    payload.description_ka || payload.description || "",
  ).trim();

  const normalizedVariants = normalizeVariantEntries(payload.variants || []);

  const normalizedImages = normalizeImageEntries(payload.images || []);

  const activeVariantPrices = normalizedVariants
    .filter((variant) => variant.is_active === 1)
    .map((variant) => variant.price);

  const variantPricesForBase =
    activeVariantPrices.length > 0
      ? activeVariantPrices
      : normalizedVariants.map((variant) => variant.price);

  const basePrice = Math.min(...variantPricesForBase);

  const sortOrder = parseSortOrder(payload.sort_order, 0);

  const seoTitleEn = cleanOptionalString(
    payload.seo_title_en,
    255,
    "English SEO title",
  );

  const seoTitleKa = cleanOptionalString(
    payload.seo_title_ka,
    255,
    "Georgian SEO title",
  );

  const seoDescriptionEn = cleanOptionalString(
    payload.seo_description_en,
    500,
    "English SEO description",
  );

  const seoDescriptionKa = cleanOptionalString(
    payload.seo_description_ka,
    500,
    "Georgian SEO description",
  );

  if (!categoryId) {
    throw new ApiError(400, "Category is required.");
  }

  if (!nameEn) {
    throw new ApiError(400, "English product name is required.");
  }

  if (!nameKa) {
    throw new ApiError(400, "Georgian product name is required.");
  }

  if (
    nameEn.length > MAX_PRODUCT_NAME_LENGTH ||
    nameKa.length > MAX_PRODUCT_NAME_LENGTH
  ) {
    throw new ApiError(400, "Product name is too long.");
  }

  if (!slug) {
    throw new ApiError(400, "Slug is required.");
  }

  if (slug.length > MAX_SLUG_LENGTH) {
    throw new ApiError(400, "Slug is too long.");
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new ApiError(
      400,
      "Slug can contain only lowercase letters, numbers, and hyphens.",
    );
  }

  if (
    descriptionEn.length > MAX_DESCRIPTION_LENGTH ||
    descriptionKa.length > MAX_DESCRIPTION_LENGTH
  ) {
    throw new ApiError(400, "Description is too long.");
  }

  if (basePrice === null || basePrice > MAX_PRICE) {
    throw new ApiError(400, `Base price must be between 0 and ${MAX_PRICE}.`);
  }

  const categoryExists =
    await adminProductsRepository.categoryExists(categoryId);

  if (!categoryExists) {
    throw new ApiError(400, "Selected category does not exist.");
  }

  if (collectionId !== null) {
    const collectionExists =
      await adminProductsRepository.collectionExists(collectionId);

    if (!collectionExists) {
      throw new ApiError(400, "Selected collection does not exist.");
    }
  }

  const duplicateProduct = await adminProductsRepository.findProductBySlug(
    slug,
    productIdToExclude,
  );

  if (duplicateProduct) {
    throw new ApiError(400, "Slug is already used by another product.");
  }

  const variantColorKeys = new Set(
    normalizedVariants.map((variant) => normalizeKey(variant.color_key)),
  );

  normalizedImages.forEach((image, index) => {
    if (!image.color_key || image.color_key === "all") {
      return;
    }

    if (!variantColorKeys.has(normalizeKey(image.color_key))) {
      throw new ApiError(
        400,
        `Image ${index + 1}: assigned color must match an existing variant color or be All colors.`,
      );
    }
  });

  return {
    category_id: categoryId,
    collection_id: collectionId,
    name_en: nameEn,
    name_ka: nameKa,
    slug,
    description_en: descriptionEn || null,
    description_ka: descriptionKa || null,
    base_price: basePrice,
    is_active: parseBooleanNumber(payload.is_active, 1, "Product is_active"),
    sort_order: sortOrder,
    seo_title_en: seoTitleEn,
    seo_title_ka: seoTitleKa,
    seo_description_en: seoDescriptionEn,
    seo_description_ka: seoDescriptionKa,
    images: normalizedImages,
    variants: normalizedVariants,
  };
}

function normalizeAdminProductListItem(product) {
  const basePrice = normalizeMoney(product.base_price);

  const price = normalizeMoney(product.price ?? basePrice);

  const totalStock = Number(product.total_stock || 0);

  return {
    ...product,
    collection_id: product.collection_id ? Number(product.collection_id) : null,
    collection_name:
      product.collection_name_en || product.collection_name_ka || "",
    base_price: price,
    price,
    total_stock: totalStock,
    variant_count: Number(product.variant_count || 0),
    image_count: Number(product.image_count || 0),
    is_active: toBoolean(product.is_active),
    name: product.name_en || product.name_ka || "",
    description: product.description_en || product.description_ka || "",
    category_name: product.category_name_en || product.category_name_ka || "",
    is_new: false,
  };
}

function normalizeAdminProductImage(image) {
  const isCover = image.image_type === "card_cover";

  return {
    ...image,
    is_active: toBoolean(image.is_active),
    image_url: image.url || "",
    color: image.color_key || GENERAL_IMAGE_VALUE,
    is_cover: isCover,
  };
}

function normalizeAdminProductVariant(variant) {
  const price = normalizeMoney(variant.price);

  const stockQuantity = Number(variant.stock_quantity || 0);

  return {
    ...variant,
    price,
    stock_quantity: stockQuantity,
    is_active: toBoolean(variant.is_active),
    color: variant.color_key || "",
    stock: stockQuantity,
  };
}

function normalizeAdminProductDetails(product, images, variants) {
  const basePrice = normalizeMoney(product.base_price);

  return {
    ...product,
    collection_id: product.collection_id ? Number(product.collection_id) : null,
    collection_name:
      product.collection_name_en || product.collection_name_ka || "",
    base_price: basePrice,
    is_active: toBoolean(product.is_active),
    name: product.name_en || product.name_ka || "",
    description: product.description_en || product.description_ka || "",
    category_name: product.category_name_en || product.category_name_ka || "",
    is_new: false,
    images: images.map(normalizeAdminProductImage),
    variants: variants.map(normalizeAdminProductVariant),
  };
}

async function getAdminProducts() {
  const products = await adminProductsRepository.findAdminProducts();

  return products.map(normalizeAdminProductListItem);
}

async function getAdminProductById(productId) {
  const product = await adminProductsRepository.findAdminProductById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  const [images, variants] = await Promise.all([
    adminProductsRepository.findImagesForAdminProduct(productId),
    adminProductsRepository.findVariantsForAdminProduct(productId),
  ]);

  return normalizeAdminProductDetails(product, images, variants);
}

function handleDuplicateProductError(error) {
  if (error?.code === "ER_DUP_ENTRY") {
    throw new ApiError(
      400,
      "A product with this slug or variant color/size combination already exists.",
    );
  }

  if (error?.statusCode) {
    throw new ApiError(error.statusCode, error.message);
  }

  throw error;
}

async function createAdminProduct(body) {
  const product = await validateProductPayload(body);

  try {
    const productId = await adminProductsRepository.withTransaction(
      async (connection) => {
        const insertedProductId = await adminProductsRepository.insertProduct(
          connection,
          product,
        );

        await adminProductsRepository.replaceProductImages(
          connection,
          insertedProductId,
          product.images,
        );

        await adminProductsRepository.syncProductVariants(
          connection,
          insertedProductId,
          product.variants,
        );

        return insertedProductId;
      },
    );

    return {
      message: "Product created successfully",
      productId,
    };
  } catch (error) {
    handleDuplicateProductError(error);
  }
}

async function updateAdminProduct(productId, body) {
  const existingProduct =
    await adminProductsRepository.findAdminProductById(productId);

  if (!existingProduct) {
    throw new ApiError(404, "Product not found.");
  }

  const product = await validateProductPayload(body, {
    productIdToExclude: productId,
  });

  try {
    await adminProductsRepository.withTransaction(async (connection) => {
      await adminProductsRepository.updateProduct(
        connection,
        productId,
        product,
      );

      await adminProductsRepository.replaceProductImages(
        connection,
        productId,
        product.images,
      );

      await adminProductsRepository.syncProductVariants(
        connection,
        productId,
        product.variants,
      );
    });

    return {
      message: "Product updated successfully",
    };
  } catch (error) {
    handleDuplicateProductError(error);
  }
}

async function updateAdminProductStatus(productId, isActive) {
  const affectedRows = await adminProductsRepository.updateProductStatus(
    productId,
    isActive ? 1 : 0,
  );

  if (affectedRows === 0) {
    throw new ApiError(404, "Product not found.");
  }

  return {
    message: isActive
      ? "Product activated successfully."
      : "Product deactivated successfully.",
  };
}

async function deleteAdminProduct(productId) {
  const affectedRows =
    await adminProductsRepository.deactivateProduct(productId);

  if (affectedRows === 0) {
    throw new ApiError(404, "Product not found.");
  }

  return {
    message: "Product deactivated successfully",
  };
}

module.exports = {
  getAdminProducts,
  getAdminProductById,
  createAdminProduct,
  updateAdminProduct,
  updateAdminProductStatus,
  deleteAdminProduct,
};
