const pool = require("../../config/db");

async function findAllAdminCategories() {
  const [rows] = await pool.query(`
    SELECT
      c.id,
      c.slug,
      c.name_en,
      c.name_ka,
      c.is_active,
      c.sort_order,
      c.created_at,
      c.updated_at,
      COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY
      c.id,
      c.slug,
      c.name_en,
      c.name_ka,
      c.is_active,
      c.sort_order,
      c.created_at,
      c.updated_at
    ORDER BY c.sort_order ASC, c.name_en ASC
  `);

  return rows;
}

async function findCategoryById(categoryId) {
  const [rows] = await pool.query(
    `
    SELECT
      c.id,
      c.slug,
      c.name_en,
      c.name_ka,
      c.is_active,
      c.sort_order,
      c.created_at,
      c.updated_at,
      COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    WHERE c.id = ?
    GROUP BY
      c.id,
      c.slug,
      c.name_en,
      c.name_ka,
      c.is_active,
      c.sort_order,
      c.created_at,
      c.updated_at
    LIMIT 1
    `,
    [categoryId],
  );

  return rows[0] || null;
}

async function findCategoryBySlug(slug, excludeId = null) {
  const params = [slug];

  let query = `
    SELECT id
    FROM categories
    WHERE slug = ?
  `;

  if (excludeId) {
    query += " AND id <> ?";
    params.push(excludeId);
  }

  query += " LIMIT 1";

  const [rows] = await pool.query(query, params);

  return rows[0] || null;
}

async function createCategory(category) {
  const [result] = await pool.query(
    `
    INSERT INTO categories (
      slug,
      name_en,
      name_ka,
      is_active,
      sort_order
    )
    VALUES (?, ?, ?, ?, ?)
    `,
    [
      category.slug,
      category.name_en,
      category.name_ka,
      category.is_active,
      category.sort_order,
    ],
  );

  return result.insertId;
}

async function updateCategory(categoryId, category) {
  const [result] = await pool.query(
    `
    UPDATE categories
    SET
      slug = ?,
      name_en = ?,
      name_ka = ?,
      is_active = ?,
      sort_order = ?
    WHERE id = ?
    `,
    [
      category.slug,
      category.name_en,
      category.name_ka,
      category.is_active,
      category.sort_order,
      categoryId,
    ],
  );

  return result.affectedRows;
}

async function updateCategoryStatus(categoryId, isActive) {
  const [result] = await pool.query(
    `
    UPDATE categories
    SET is_active = ?
    WHERE id = ?
    `,
    [isActive, categoryId],
  );

  return result.affectedRows;
}

async function countProductsInCategory(categoryId) {
  const [rows] = await pool.query(
    `
    SELECT COUNT(*) AS product_count
    FROM products
    WHERE category_id = ?
    `,
    [categoryId],
  );

  return Number(rows[0]?.product_count || 0);
}

async function deleteCategory(categoryId) {
  const [result] = await pool.query(
    `
    DELETE FROM categories
    WHERE id = ?
    `,
    [categoryId],
  );

  return result.affectedRows;
}

module.exports = {
  findAllAdminCategories,
  findCategoryById,
  findCategoryBySlug,
  createCategory,
  updateCategory,
  updateCategoryStatus,
  countProductsInCategory,
  deleteCategory,
};
