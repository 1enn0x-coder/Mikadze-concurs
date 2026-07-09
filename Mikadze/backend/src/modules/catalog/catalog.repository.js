const pool = require("../../config/db");

async function findPublicCategories() {
  const [rows] = await pool.query(`
    SELECT
      id,
      slug,
      name_en,
      name_ka,
      sort_order
    FROM categories
    WHERE is_active = 1
    ORDER BY sort_order ASC, name_en ASC
  `);

  return rows;
}

async function findPublicProductColors() {
  const [rows] = await pool.query(`
    SELECT
      v.color_key,
      v.color_name_en,
      v.color_name_ka,
      v.color_hex
    FROM product_variants v
    INNER JOIN (
      SELECT
        MIN(v2.id) AS representative_variant_id
      FROM product_variants v2
      INNER JOIN products p2
        ON p2.id = v2.product_id
      INNER JOIN categories c2
        ON c2.id = p2.category_id
      WHERE p2.is_active = 1
        AND c2.is_active = 1
        AND v2.is_active = 1
        AND v2.color_key IS NOT NULL
        AND TRIM(v2.color_key) <> ''
      GROUP BY v2.color_key
    ) selected_color
      ON selected_color.representative_variant_id = v.id
    ORDER BY v.color_name_en ASC, v.color_key ASC
  `);

  return rows;
}

async function findPublicProducts(filters = {}) {
  const {
    category = "",
    collection = "",
    color = "",
    search = "",
    sort = "newest",
  } = filters;

  let sql = `
    SELECT
      p.id,
      p.name_en,
      p.name_ka,
      p.slug,
      p.description_en,
      p.description_ka,
      p.base_price,
      p.created_at,
      c.id AS category_id,
      c.name_en AS category_name_en,
      c.name_ka AS category_name_ka,
      c.slug AS category_slug,
      cl.id AS collection_id,
      cl.slug AS collection_slug,
      cl.name_en AS collection_name_en,
      cl.name_ka AS collection_name_ka,
      COALESCE(
        MIN(CASE WHEN v.stock_quantity > 0 THEN v.price END),
        MIN(v.price)
      ) AS price,
      SUM(v.stock_quantity) AS total_stock,
      GROUP_CONCAT(DISTINCT v.color_key ORDER BY v.color_key SEPARATOR '||') AS colors
    FROM products p
    INNER JOIN categories c ON p.category_id = c.id
    LEFT JOIN collections cl
      ON cl.id = p.collection_id
      AND cl.is_active = 1
    INNER JOIN product_variants v ON v.product_id = p.id
    WHERE p.is_active = 1
      AND c.is_active = 1
      AND v.is_active = 1
  `;

  const params = [];

  if (category) {
    sql += " AND c.slug = ?";
    params.push(category);
  }

  if (collection) {
    sql += " AND cl.slug = ?";
    params.push(collection);
  }

  if (color) {
    sql += `
    AND EXISTS (
      SELECT 1
      FROM product_variants filtered_variant
      WHERE filtered_variant.product_id = p.id
        AND filtered_variant.is_active = 1
        AND filtered_variant.color_key = ?
    )
  `;

    params.push(color);
  }

  if (search) {
    sql += `
      AND (
        p.name_en LIKE ?
        OR p.name_ka LIKE ?
        OR p.description_en LIKE ?
        OR p.description_ka LIKE ?
        OR cl.name_en LIKE ?
        OR cl.name_ka LIKE ?
      )
    `;

    const searchPattern = `%${search}%`;
    params.push(
      searchPattern,
      searchPattern,
      searchPattern,
      searchPattern,
      searchPattern,
      searchPattern,
    );
  }

  sql += `
    GROUP BY
      p.id,
      p.name_en,
      p.name_ka,
      p.slug,
      p.description_en,
      p.description_ka,
      p.base_price,
      p.created_at,
      c.id,
      c.name_en,
      c.name_ka,
      c.slug,
      cl.id,
      cl.slug,
      cl.name_en,
      cl.name_ka
  `;

  switch (sort) {
    case "price_asc":
      sql += " ORDER BY price ASC, p.created_at DESC";
      break;

    case "price_desc":
      sql += " ORDER BY price DESC, p.created_at DESC";
      break;

    case "name_asc":
      sql += " ORDER BY p.name_en ASC";
      break;

    case "newest":
    default:
      sql += " ORDER BY p.created_at DESC";
      break;
  }

  const [rows] = await pool.query(sql, params);

  return rows;
}

async function findImagesForProducts(productIds) {
  if (!productIds.length) {
    return [];
  }

  const [rows] = await pool.query(
    `
    SELECT
      id,
      product_id,
      url,
      image_type,
      color_key,
      alt_text_en,
      alt_text_ka,
      sort_order
    FROM product_images
    WHERE product_id IN (?)
      AND is_active = 1
    ORDER BY product_id ASC, sort_order ASC, id ASC
    `,
    [productIds],
  );

  return rows;
}

async function findActiveVariantsForProducts(productIds) {
  if (!productIds.length) {
    return [];
  }

  const [rows] = await pool.query(
    `
    SELECT
      id,
      product_id,
      color_key,
      color_name_en,
      color_name_ka,
      color_hex,
      size,
      price,
      stock_quantity
    FROM product_variants
    WHERE product_id IN (?)
      AND is_active = 1
    ORDER BY product_id ASC, color_name_en ASC, size ASC, id ASC
    `,
    [productIds],
  );

  return rows;
}

async function findPublicProductBySlug(slug) {
  const [rows] = await pool.query(
    `
    SELECT
      p.id,
      p.name_en,
      p.name_ka,
      p.slug,
      p.description_en,
      p.description_ka,
      p.base_price,
      p.is_active,
      p.seo_title_en,
      p.seo_title_ka,
      p.seo_description_en,
      p.seo_description_ka,
      p.created_at,
      c.id AS category_id,
      c.name_en AS category_name_en,
      c.name_ka AS category_name_ka,
      c.slug AS category_slug,
      cl.id AS collection_id,
      cl.slug AS collection_slug,
      cl.name_en AS collection_name_en,
      cl.name_ka AS collection_name_ka
    FROM products p
    INNER JOIN categories c ON p.category_id = c.id
    LEFT JOIN collections cl
      ON cl.id = p.collection_id
      AND cl.is_active = 1
    WHERE p.slug = ?
      AND p.is_active = 1
      AND c.is_active = 1
    LIMIT 1
    `,
    [slug],
  );

  return rows[0] || null;
}

async function findStandardImagesForProduct(productId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      url,
      image_type,
      color_key,
      alt_text_en,
      alt_text_ka,
      sort_order
    FROM product_images
    WHERE product_id = ?
      AND is_active = 1
      AND image_type = 'standard'
    ORDER BY sort_order ASC, id ASC
    `,
    [productId],
  );

  return rows;
}

async function findActiveVariantsForProduct(productId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      color_key,
      color_name_en,
      color_name_ka,
      color_hex,
      size,
      price,
      stock_quantity,
      is_active
    FROM product_variants
    WHERE product_id = ?
      AND is_active = 1
    ORDER BY color_name_en ASC, size ASC
    `,
    [productId],
  );

  return rows;
}

module.exports = {
  findPublicCategories,
  findPublicProductColors,
  findPublicProducts,
  findImagesForProducts,
  findActiveVariantsForProducts,
  findPublicProductBySlug,
  findStandardImagesForProduct,
  findActiveVariantsForProduct,
};
