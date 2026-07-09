const pool = require("../../config/db");

async function findAdminProducts() {
  const [rows] = await pool.query(`
    SELECT
      p.id,
      p.name_en,
      p.name_ka,
      p.slug,
      p.description_en,
      p.description_ka,
      p.base_price,
      p.is_active,
      p.sort_order,
      p.created_at,
      p.updated_at,
      p.collection_id,
      c.id AS category_id,
      c.name_en AS category_name_en,
      c.name_ka AS category_name_ka,
      c.slug AS category_slug,
      cl.slug AS collection_slug,
      cl.name_en AS collection_name_en,
      cl.name_ka AS collection_name_ka,
      MIN(
        CASE
          WHEN v.is_active = 1 THEN v.price
          ELSE NULL
        END
      ) AS price,
      COALESCE(SUM(CASE WHEN v.is_active = 1 THEN v.stock_quantity ELSE 0 END), 0) AS total_stock,
      COUNT(DISTINCT v.id) AS variant_count,
      COUNT(DISTINCT pi.id) AS image_count
    FROM products p
    INNER JOIN categories c ON p.category_id = c.id
    LEFT JOIN collections cl ON cl.id = p.collection_id
    LEFT JOIN product_variants v ON v.product_id = p.id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_active = 1
    GROUP BY
      p.id,
      p.name_en,
      p.name_ka,
      p.slug,
      p.description_en,
      p.description_ka,
      p.base_price,
      p.is_active,
      p.sort_order,
      p.created_at,
      p.updated_at,
      p.collection_id,
      c.id,
      c.name_en,
      c.name_ka,
      c.slug,
      cl.slug,
      cl.name_en,
      cl.name_ka
    ORDER BY p.created_at DESC, p.id DESC
  `);

  return rows;
}

async function findAdminProductById(productId) {
  const [rows] = await pool.query(
    `
    SELECT
      p.id,
      p.category_id,
      p.collection_id,
      p.name_en,
      p.name_ka,
      p.slug,
      p.description_en,
      p.description_ka,
      p.base_price,
      p.is_active,
      p.sort_order,
      p.seo_title_en,
      p.seo_title_ka,
      p.seo_description_en,
      p.seo_description_ka,
      p.created_at,
      p.updated_at,
      c.name_en AS category_name_en,
      c.name_ka AS category_name_ka,
      c.slug AS category_slug,
      cl.slug AS collection_slug,
      cl.name_en AS collection_name_en,
      cl.name_ka AS collection_name_ka
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    LEFT JOIN collections cl ON cl.id = p.collection_id
    WHERE p.id = ?
    LIMIT 1
    `,
    [productId],
  );

  return rows[0] || null;
}

async function findImagesForAdminProduct(productId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      url,
      image_type,
      color_key,
      alt_text_en,
      alt_text_ka,
      sort_order,
      is_active,
      created_at,
      updated_at
    FROM product_images
    WHERE product_id = ?
    ORDER BY sort_order ASC, id ASC
    `,
    [productId],
  );

  return rows;
}

async function findVariantsForAdminProduct(productId) {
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
      is_active,
      created_at,
      updated_at
    FROM product_variants
    WHERE product_id = ?
    ORDER BY color_name_en ASC, size ASC, id ASC
    `,
    [productId],
  );

  return rows;
}

async function categoryExists(categoryId) {
  const [rows] = await pool.query(
    `
    SELECT id
    FROM categories
    WHERE id = ?
    LIMIT 1
    `,
    [categoryId],
  );

  return rows.length > 0;
}

async function collectionExists(collectionId) {
  const [rows] = await pool.query(
    `
    SELECT id
    FROM collections
    WHERE id = ?
    LIMIT 1
    `,
    [collectionId],
  );

  return rows.length > 0;
}

async function findProductBySlug(slug, excludeProductId = null) {
  const params = [slug];

  let sql = `
    SELECT id
    FROM products
    WHERE slug = ?
  `;

  if (excludeProductId) {
    sql += " AND id <> ?";
    params.push(excludeProductId);
  }

  sql += " LIMIT 1";

  const [rows] = await pool.query(sql, params);

  return rows[0] || null;
}

async function withTransaction(callback) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const result = await callback(connection);

    await connection.commit();

    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function insertProduct(connection, product) {
  const [result] = await connection.query(
    `
    INSERT INTO products (
      category_id,
      collection_id,
      name_en,
      name_ka,
      slug,
      description_en,
      description_ka,
      base_price,
      is_active,
      sort_order,
      seo_title_en,
      seo_title_ka,
      seo_description_en,
      seo_description_ka
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      product.category_id,
      product.collection_id,
      product.name_en,
      product.name_ka,
      product.slug,
      product.description_en,
      product.description_ka,
      product.base_price,
      product.is_active,
      product.sort_order,
      product.seo_title_en,
      product.seo_title_ka,
      product.seo_description_en,
      product.seo_description_ka,
    ],
  );

  return result.insertId;
}

async function updateProduct(connection, productId, product) {
  const [result] = await connection.query(
    `
    UPDATE products
    SET
      category_id = ?,
      collection_id = ?,
      name_en = ?,
      name_ka = ?,
      slug = ?,
      description_en = ?,
      description_ka = ?,
      base_price = ?,
      is_active = ?,
      sort_order = ?,
      seo_title_en = ?,
      seo_title_ka = ?,
      seo_description_en = ?,
      seo_description_ka = ?
    WHERE id = ?
    `,
    [
      product.category_id,
      product.collection_id,
      product.name_en,
      product.name_ka,
      product.slug,
      product.description_en,
      product.description_ka,
      product.base_price,
      product.is_active,
      product.sort_order,
      product.seo_title_en,
      product.seo_title_ka,
      product.seo_description_en,
      product.seo_description_ka,
      productId,
    ],
  );

  return result.affectedRows;
}

async function replaceProductImages(connection, productId, images) {
  await connection.query("DELETE FROM product_images WHERE product_id = ?", [
    productId,
  ]);

  for (let i = 0; i < images.length; i += 1) {
    const image = images[i];

    await connection.query(
      `
      INSERT INTO product_images (
        product_id,
        url,
        image_type,
        color_key,
        alt_text_en,
        alt_text_ka,
        sort_order,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        productId,
        image.url,
        image.image_type,
        image.color_key,
        image.alt_text_en,
        image.alt_text_ka,
        image.sort_order || i + 1,
        image.is_active,
      ],
    );
  }
}

async function findExistingVariantIds(connection, productId) {
  const [rows] = await connection.query(
    `
    SELECT id
    FROM product_variants
    WHERE product_id = ?
    `,
    [productId],
  );

  return rows.map((row) => Number(row.id));
}

async function findVariantByColorAndSize(
  connection,
  productId,
  colorKey,
  size,
) {
  const [rows] = await connection.query(
    `
    SELECT id
    FROM product_variants
    WHERE product_id = ?
      AND color_key = ?
      AND size = ?
    LIMIT 1
    `,
    [productId, colorKey, size],
  );

  return rows[0] || null;
}

async function updateExistingVariant(connection, productId, variant) {
  await connection.query(
    `
    UPDATE product_variants
    SET
      color_key = ?,
      color_name_en = ?,
      color_name_ka = ?,
      color_hex = ?,
      size = ?,
      price = ?,
      stock_quantity = ?,
      is_active = ?
    WHERE id = ?
      AND product_id = ?
    `,
    [
      variant.color_key,
      variant.color_name_en,
      variant.color_name_ka,
      variant.color_hex,
      variant.size,
      variant.price,
      variant.stock_quantity,
      variant.is_active,
      variant.id,
      productId,
    ],
  );
}

async function updateMatchingVariant(
  connection,
  productId,
  variant,
  existingId,
) {
  await connection.query(
    `
    UPDATE product_variants
    SET
      color_name_en = ?,
      color_name_ka = ?,
      color_hex = ?,
      price = ?,
      stock_quantity = ?,
      is_active = ?
    WHERE id = ?
      AND product_id = ?
    `,
    [
      variant.color_name_en,
      variant.color_name_ka,
      variant.color_hex,
      variant.price,
      variant.stock_quantity,
      variant.is_active,
      existingId,
      productId,
    ],
  );
}

async function insertVariant(connection, productId, variant) {
  const [result] = await connection.query(
    `
    INSERT INTO product_variants (
      product_id,
      color_key,
      color_name_en,
      color_name_ka,
      color_hex,
      size,
      price,
      stock_quantity,
      is_active
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      productId,
      variant.color_key,
      variant.color_name_en,
      variant.color_name_ka,
      variant.color_hex,
      variant.size,
      variant.price,
      variant.stock_quantity,
      variant.is_active,
    ],
  );

  return result.insertId;
}

async function deactivateMissingVariants(
  connection,
  productId,
  idsToDeactivate,
) {
  if (!idsToDeactivate.length) {
    return;
  }

  await connection.query(
    `
    UPDATE product_variants
    SET is_active = 0
    WHERE product_id = ?
      AND id IN (?)
    `,
    [productId, idsToDeactivate],
  );
}

async function syncProductVariants(connection, productId, variants) {
  const existingIds = await findExistingVariantIds(connection, productId);
  const submittedIds = new Set();

  for (const variant of variants) {
    if (variant.id) {
      if (!existingIds.includes(Number(variant.id))) {
        const error = new Error(
          "One of the submitted variants does not belong to this product.",
        );
        error.statusCode = 400;
        throw error;
      }

      await updateExistingVariant(connection, productId, variant);
      submittedIds.add(Number(variant.id));
      continue;
    }

    const matchingVariant = await findVariantByColorAndSize(
      connection,
      productId,
      variant.color_key,
      variant.size,
    );

    if (matchingVariant) {
      const existingId = Number(matchingVariant.id);
      await updateMatchingVariant(connection, productId, variant, existingId);
      submittedIds.add(existingId);
      continue;
    }

    const insertedId = await insertVariant(connection, productId, variant);
    submittedIds.add(Number(insertedId));
  }

  const idsToDeactivate = existingIds.filter((id) => !submittedIds.has(id));

  await deactivateMissingVariants(connection, productId, idsToDeactivate);
}

async function updateProductStatus(productId, isActive) {
  const [result] = await pool.query(
    `
    UPDATE products
    SET is_active = ?
    WHERE id = ?
    `,
    [isActive, productId],
  );

  return result.affectedRows;
}

async function deactivateProduct(productId) {
  const [result] = await pool.query(
    `
    UPDATE products
    SET is_active = 0
    WHERE id = ?
    `,
    [productId],
  );

  return result.affectedRows;
}

module.exports = {
  findAdminProducts,
  findAdminProductById,
  findImagesForAdminProduct,
  findVariantsForAdminProduct,
  categoryExists,
  collectionExists,
  findProductBySlug,
  withTransaction,
  insertProduct,
  updateProduct,
  replaceProductImages,
  syncProductVariants,
  updateProductStatus,
  deactivateProduct,
};
