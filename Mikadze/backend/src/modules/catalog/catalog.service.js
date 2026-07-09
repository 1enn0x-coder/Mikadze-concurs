const ApiError = require("../../shared/ApiError");
const catalogRepository = require("./catalog.repository");

const GENERAL_KEY = "__GENERAL__";

function imageColorKey(value) {
  const trimmed = String(value || "").trim();
  return trimmed || GENERAL_KEY;
}

function buildListingImageMaps(imageRows, productColors = []) {
  const byColor = {};
  const generalCovers = [];
  const generalStandard = [];
  let firstImage = null;

  imageRows.forEach((image) => {
    if (!firstImage) {
      firstImage = image;
    }

    const key = imageColorKey(image.color_key === "all" ? "" : image.color_key);

    if (key === GENERAL_KEY) {
      if (image.image_type === "card_cover") {
        generalCovers.push(image);
      } else {
        generalStandard.push(image);
      }

      return;
    }

    if (!byColor[key]) {
      byColor[key] = {
        covers: [],
        standard: [],
      };
    }

    if (image.image_type === "card_cover") {
      byColor[key].covers.push(image);
    } else {
      byColor[key].standard.push(image);
    }
  });

  const fallbackImage =
    generalCovers[0]?.url || generalStandard[0]?.url || firstImage?.url || "";

  const defaultCover = generalCovers[0]?.url || fallbackImage || "";

  const colorPreviews = {};

  productColors.forEach((color) => {
    const colorGroup = byColor[color] || { covers: [], standard: [] };

    colorPreviews[color] =
      colorGroup.covers[0]?.url ||
      colorGroup.standard[0]?.url ||
      defaultCover ||
      fallbackImage ||
      "";
  });

  return {
    color_previews: colorPreviews,
    main_image: defaultCover || fallbackImage || "",
  };
}

function groupRowsByProduct(rows) {
  const rowsByProduct = new Map();

  rows.forEach((row) => {
    if (!rowsByProduct.has(row.product_id)) {
      rowsByProduct.set(row.product_id, []);
    }

    rowsByProduct.get(row.product_id).push(row);
  });

  return rowsByProduct;
}

function buildColorOptions(variants = []) {
  const optionsByColor = new Map();

  variants.forEach((variant) => {
    const colorKey = String(variant.color_key || "").trim();

    if (!colorKey) {
      return;
    }

    if (!optionsByColor.has(colorKey)) {
      optionsByColor.set(colorKey, {
        color_key: colorKey,
        color_name_en: variant.color_name_en,
        color_name_ka: variant.color_name_ka,
        color_hex: variant.color_hex,
        active_min_price: null,
        in_stock_min_price: null,
        stock_quantity: 0,
      });
    }

    const option = optionsByColor.get(colorKey);
    const variantPrice = Number(variant.price ?? 0);
    const variantStock = Number(variant.stock_quantity ?? 0);

    option.active_min_price =
      option.active_min_price === null
        ? variantPrice
        : Math.min(option.active_min_price, variantPrice);

    if (variantStock > 0) {
      option.in_stock_min_price =
        option.in_stock_min_price === null
          ? variantPrice
          : Math.min(option.in_stock_min_price, variantPrice);
    }

    option.stock_quantity += variantStock;
  });

  return Array.from(optionsByColor.values()).map((option) => {
    const price = Number(
      option.in_stock_min_price ?? option.active_min_price ?? 0,
    );

    return {
      color_key: option.color_key,
      color_name_en: option.color_name_en,
      color_name_ka: option.color_name_ka,
      color_hex: option.color_hex,
      price,
      stock_quantity: option.stock_quantity,
      is_available: option.stock_quantity > 0,
      is_sold_out: option.stock_quantity === 0,
    };
  });
}

function findCheapestColorOption(colorOptions = [], onlyAvailable = false) {
  const eligibleOptions = onlyAvailable
    ? colorOptions.filter((option) => option.is_available)
    : colorOptions;

  return (
    eligibleOptions.reduce((cheapest, option) => {
      if (!cheapest || option.price < cheapest.price) {
        return option;
      }

      return cheapest;
    }, null) || null
  );
}

function findDefaultColorOption(colorOptions = []) {
  return (
    findCheapestColorOption(colorOptions, true) ||
    findCheapestColorOption(colorOptions, false)
  );
}

function normalizeListingProduct(
  row,
  imageRows = [],
  variantRows = [],
  matchedColorKey = "",
) {
  const colorOptions = buildColorOptions(variantRows);
  const colors = colorOptions.map((option) => option.color_key);
  const imageMap = buildListingImageMaps(imageRows, colors);

  const totalStock = colorOptions.reduce(
    (sum, option) => sum + option.stock_quantity,
    0,
  );

  const normalizedMatchedColorKey = String(matchedColorKey || "")
    .trim()
    .toLowerCase();

  const matchedColorOption = normalizedMatchedColorKey
    ? colorOptions.find(
        (option) => option.color_key === normalizedMatchedColorKey,
      ) || null
    : null;

  const defaultColorOption = findDefaultColorOption(colorOptions);

  const displayColorKey =
    matchedColorOption?.color_key || defaultColorOption?.color_key || null;

  const selectedColorImage = displayColorKey
    ? imageMap.color_previews[displayColorKey]
    : "";

  const globalDisplayPrice = Number(
    defaultColorOption?.price ?? row.price ?? row.base_price ?? 0,
  );

  const matchedColorPrice = matchedColorOption?.price ?? null;
  const cardDisplayPrice = matchedColorPrice ?? globalDisplayPrice;

  const hasOtherAvailableColors = Boolean(
    matchedColorOption &&
    colorOptions.some(
      (option) =>
        option.color_key !== matchedColorOption.color_key &&
        option.is_available,
    ),
  );

  return {
    ...row,
    collection_id: row.collection_id ? Number(row.collection_id) : null,
    collection_name: row.collection_name_en || row.collection_name_ka || "",
    price: globalDisplayPrice,
    display_price: cardDisplayPrice,
    base_price: globalDisplayPrice,
    total_stock: totalStock,
    colors,
    color_options: colorOptions,
    is_available: totalStock > 0,
    is_sold_out: totalStock === 0,
    matched_color_key: matchedColorOption?.color_key || null,
    matched_color_stock: matchedColorOption?.stock_quantity ?? null,
    matched_color_price: matchedColorPrice,
    matched_color_is_available: matchedColorOption?.is_available ?? null,
    matched_color_is_sold_out: matchedColorOption?.is_sold_out ?? null,
    has_other_available_colors: hasOtherAvailableColors,
    default_color_key: defaultColorOption?.color_key || null,
    display_color_key: displayColorKey,
    main_image: selectedColorImage || imageMap.main_image,
    color_previews: imageMap.color_previews,
  };
}

function normalizeProductDetails(product, images, variants) {
  const normalizedVariants = variants.map((variant) => {
    const stockQuantity = Number(variant.stock_quantity ?? 0);

    return {
      ...variant,
      price: Number(variant.price ?? 0),
      stock_quantity: stockQuantity,
      is_active: Number(variant.is_active ?? 0),
      is_available: stockQuantity > 0,
      is_sold_out: stockQuantity === 0,
    };
  });

  const colorOptions = buildColorOptions(normalizedVariants);
  const defaultColorOption = findDefaultColorOption(colorOptions);

  const displayPrice = Number(
    defaultColorOption?.price ?? product.base_price ?? 0,
  );
  const totalStock = colorOptions.reduce(
    (sum, option) => sum + option.stock_quantity,
    0,
  );

  return {
    ...product,
    collection_id: product.collection_id ? Number(product.collection_id) : null,
    collection_name:
      product.collection_name_en || product.collection_name_ka || "",
    price: displayPrice,
    display_price: displayPrice,
    base_price: displayPrice,
    total_stock: totalStock,
    is_available: totalStock > 0,
    is_sold_out: totalStock === 0,
    colors: colorOptions.map((option) => option.color_key),
    color_options: colorOptions,
    default_color_key: defaultColorOption?.color_key || null,
    images,
    variants: normalizedVariants,
  };
}

async function getPublicCategories() {
  return catalogRepository.findPublicCategories();
}

async function getPublicProductColors() {
  const colorOptions = await catalogRepository.findPublicProductColors();

  return {
    colors: colorOptions.map((row) => row.color_key),
    color_options: colorOptions,
  };
}

async function getPublicProducts(filters = {}) {
  const normalizedFilters = {
    ...filters,
    collection: String(filters.collection || "")
      .trim()
      .toLowerCase(),
    color: String(filters.color || "")
      .trim()
      .toLowerCase(),
  };

  const productRows =
    await catalogRepository.findPublicProducts(normalizedFilters);

  if (!productRows.length) {
    return [];
  }

  const productIds = productRows.map((row) => row.id);

  const [imageRows, variantRows] = await Promise.all([
    catalogRepository.findImagesForProducts(productIds),
    catalogRepository.findActiveVariantsForProducts(productIds),
  ]);

  const imagesByProduct = groupRowsByProduct(imageRows);
  const variantsByProduct = groupRowsByProduct(variantRows);

  const normalizedProducts = productRows.map((product) =>
    normalizeListingProduct(
      product,
      imagesByProduct.get(product.id) || [],
      variantsByProduct.get(product.id) || [],
      normalizedFilters.color,
    ),
  );

  if (normalizedFilters.sort === "price_asc") {
    normalizedProducts.sort(
      (left, right) => left.display_price - right.display_price,
    );
  }

  if (normalizedFilters.sort === "price_desc") {
    normalizedProducts.sort(
      (left, right) => right.display_price - left.display_price,
    );
  }

  return normalizedProducts;
}

async function getPublicProductBySlug(slug) {
  const product = await catalogRepository.findPublicProductBySlug(slug);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  const [images, variants] = await Promise.all([
    catalogRepository.findStandardImagesForProduct(product.id),
    catalogRepository.findActiveVariantsForProduct(product.id),
  ]);

  if (variants.length === 0) {
    throw new ApiError(404, "Product not found");
  }

  return normalizeProductDetails(product, images, variants);
}

module.exports = {
  getPublicCategories,
  getPublicProductColors,
  getPublicProducts,
  getPublicProductBySlug,
};
