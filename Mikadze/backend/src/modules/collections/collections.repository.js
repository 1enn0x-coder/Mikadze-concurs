const pool = require("../../config/db");

function collectionSelectFields(alias = "c") {
  return `
    ${alias}.id,
    ${alias}.slug,
    ${alias}.name_en,
    ${alias}.name_ka,
    ${alias}.short_description_en,
    ${alias}.short_description_ka,
    ${alias}.story_en,
    ${alias}.story_ka,
    ${alias}.cover_image_url,
    ${alias}.is_active,
    ${alias}.is_featured_home,
    ${alias}.is_featured_nav,
    ${alias}.sort_order,
    ${alias}.created_at,
    ${alias}.updated_at
  `;
}

async function findPublicCollections() {
  const [rows] = await pool.query(`
    SELECT
      ${collectionSelectFields("c")},
      COUNT(p.id) AS product_count
    FROM collections c
    LEFT JOIN products p
      ON p.collection_id = c.id
      AND p.is_active = 1
    WHERE c.is_active = 1
    GROUP BY
      c.id,
      c.slug,
      c.name_en,
      c.name_ka,
      c.short_description_en,
      c.short_description_ka,
      c.story_en,
      c.story_ka,
      c.cover_image_url,
      c.is_active,
      c.is_featured_home,
      c.is_featured_nav,
      c.sort_order,
      c.created_at,
      c.updated_at
    ORDER BY c.sort_order ASC, c.name_en ASC
  `);

  return rows;
}

async function findFeaturedNavCollections() {
  const [rows] = await pool.query(`
    SELECT
      id,
      slug,
      name_en,
      name_ka,
      short_description_en,
      short_description_ka,
      cover_image_url,
      sort_order
    FROM collections
    WHERE is_active = 1
      AND is_featured_nav = 1
    ORDER BY sort_order ASC, name_en ASC
  `);

  return rows;
}

async function findPublicCollectionBySlug(slug) {
  const [rows] = await pool.query(
    `
    SELECT
      ${collectionSelectFields("c")},
      COUNT(p.id) AS product_count
    FROM collections c
    LEFT JOIN products p
      ON p.collection_id = c.id
      AND p.is_active = 1
    WHERE c.slug = ?
      AND c.is_active = 1
    GROUP BY
      c.id,
      c.slug,
      c.name_en,
      c.name_ka,
      c.short_description_en,
      c.short_description_ka,
      c.story_en,
      c.story_ka,
      c.cover_image_url,
      c.is_active,
      c.is_featured_home,
      c.is_featured_nav,
      c.sort_order,
      c.created_at,
      c.updated_at
    LIMIT 1
    `,
    [slug],
  );

  return rows[0] || null;
}

async function findPublicProductsByCollectionId(collectionId) {
  const [rows] = await pool.query(
    `
    SELECT
      p.id,
      p.slug,
      p.name_en,
      p.name_ka,
      p.description_en,
      p.description_ka,
      p.base_price,
      p.created_at,
      c.id AS category_id,
      c.slug AS category_slug,
      c.name_en AS category_name_en,
      c.name_ka AS category_name_ka,
      (
        SELECT pi.url
        FROM product_images pi
        WHERE pi.product_id = p.id
          AND pi.is_active = 1
        ORDER BY
          CASE WHEN pi.image_type = 'card_cover' THEN 0 ELSE 1 END,
          pi.sort_order ASC,
          pi.id ASC
        LIMIT 1
      ) AS main_image,
      (
        SELECT COALESCE(
          MIN(CASE WHEN v.stock_quantity > 0 THEN v.price END),
          MIN(v.price),
          p.base_price
        )
        FROM product_variants v
        WHERE v.product_id = p.id
          AND v.is_active = 1
      ) AS price,
      (
        SELECT COALESCE(SUM(v.stock_quantity), 0)
        FROM product_variants v
        WHERE v.product_id = p.id
          AND v.is_active = 1
      ) AS total_stock
    FROM products p
    INNER JOIN categories c
      ON c.id = p.category_id
    WHERE p.collection_id = ?
      AND p.is_active = 1
      AND c.is_active = 1
      AND EXISTS (
        SELECT 1
        FROM product_variants available_variant
        WHERE available_variant.product_id = p.id
          AND available_variant.is_active = 1
      )
    ORDER BY p.sort_order ASC, p.created_at DESC, p.id DESC
    `,
    [collectionId],
  );

  return rows;
}

async function findAdminCollections() {
  const [rows] = await pool.query(`
    SELECT
      ${collectionSelectFields("c")},
      COUNT(p.id) AS product_count
    FROM collections c
    LEFT JOIN products p
      ON p.collection_id = c.id
    GROUP BY
      c.id,
      c.slug,
      c.name_en,
      c.name_ka,
      c.short_description_en,
      c.short_description_ka,
      c.story_en,
      c.story_ka,
      c.cover_image_url,
      c.is_active,
      c.is_featured_home,
      c.is_featured_nav,
      c.sort_order,
      c.created_at,
      c.updated_at
    ORDER BY c.sort_order ASC, c.id DESC
  `);

  return rows;
}

async function findAdminCollectionById(id) {
  const [rows] = await pool.query(
    `
    SELECT
      ${collectionSelectFields("c")},
      COUNT(p.id) AS product_count
    FROM collections c
    LEFT JOIN products p
      ON p.collection_id = c.id
    WHERE c.id = ?
    GROUP BY
      c.id,
      c.slug,
      c.name_en,
      c.name_ka,
      c.short_description_en,
      c.short_description_ka,
      c.story_en,
      c.story_ka,
      c.cover_image_url,
      c.is_active,
      c.is_featured_home,
      c.is_featured_nav,
      c.sort_order,
      c.created_at,
      c.updated_at
    LIMIT 1
    `,
    [id],
  );

  return rows[0] || null;
}

async function findCollectionBySlug(slug) {
  const [rows] = await pool.query(
    `
    SELECT ${collectionSelectFields("c")}
    FROM collections c
    WHERE c.slug = ?
    LIMIT 1
    `,
    [slug],
  );

  return rows[0] || null;
}

async function createCollection(data) {
  const [result] = await pool.query(
    `
    INSERT INTO collections (
      slug,
      name_en,
      name_ka,
      short_description_en,
      short_description_ka,
      story_en,
      story_ka,
      cover_image_url,
      is_active,
      is_featured_home,
      is_featured_nav,
      sort_order
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.slug,
      data.name_en,
      data.name_ka,
      data.short_description_en,
      data.short_description_ka,
      data.story_en,
      data.story_ka,
      data.cover_image_url,
      data.is_active,
      data.is_featured_home,
      data.is_featured_nav,
      data.sort_order,
    ],
  );

  return findAdminCollectionById(result.insertId);
}

async function updateCollection(id, data) {
  const [result] = await pool.query(
    `
    UPDATE collections
    SET
      slug = ?,
      name_en = ?,
      name_ka = ?,
      short_description_en = ?,
      short_description_ka = ?,
      story_en = ?,
      story_ka = ?,
      cover_image_url = ?,
      is_active = ?,
      is_featured_home = ?,
      is_featured_nav = ?,
      sort_order = ?
    WHERE id = ?
    `,
    [
      data.slug,
      data.name_en,
      data.name_ka,
      data.short_description_en,
      data.short_description_ka,
      data.story_en,
      data.story_ka,
      data.cover_image_url,
      data.is_active,
      data.is_featured_home,
      data.is_featured_nav,
      data.sort_order,
      id,
    ],
  );

  return result.affectedRows;
}

async function softDeleteCollection(id) {
  const [result] = await pool.query(
    `
    UPDATE collections
    SET
      is_active = 0,
      is_featured_home = 0,
      is_featured_nav = 0
    WHERE id = ?
    `,
    [id],
  );

  return result.affectedRows;
}

module.exports = {
  findPublicCollections,
  findFeaturedNavCollections,
  findPublicCollectionBySlug,
  findPublicProductsByCollectionId,

  findAdminCollections,
  findAdminCollectionById,
  findCollectionBySlug,
  createCollection,
  updateCollection,
  softDeleteCollection,
};
