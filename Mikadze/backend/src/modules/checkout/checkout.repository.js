const pool = require("../../config/db");

function db(client) {
  return client || pool;
}

async function findActiveDeliveryOptionById(deliveryOptionId, client = null) {
  const [rows] = await db(client).query(
    `
    SELECT
      id,
      name_en,
      name_ka,
      description_en,
      description_ka,
      price_gel,
      is_active,
      sort_order
    FROM delivery_options
    WHERE id = ?
      AND is_active = 1
    LIMIT 1
    `,
    [deliveryOptionId],
  );

  return rows[0] || null;
}

async function findActiveVariantsByIds(
  variantIds,
  client = null,
  options = {},
) {
  if (!variantIds.length) {
    return [];
  }

  const lockClause = options.lockForUpdate ? "FOR UPDATE" : "";

  const [rows] = await db(client).query(
    `
    SELECT
      v.id AS variant_id,
      v.product_id,
      v.color_key,
      v.color_name_en,
      v.color_name_ka,
      v.color_hex,
      v.size,
      v.price,
      v.stock_quantity,
      v.is_active AS variant_is_active,
      p.slug AS product_slug,
      p.name_en AS product_name_en,
      p.name_ka AS product_name_ka,
      p.base_price,
      p.is_active AS product_is_active,
      c.id AS category_id,
      c.slug AS category_slug,
      c.name_en AS category_name_en,
      c.name_ka AS category_name_ka,
      c.is_active AS category_is_active,
      cl.id AS collection_id,
      cl.slug AS collection_slug,
      cl.name_en AS collection_name_en,
      cl.name_ka AS collection_name_ka
    FROM product_variants v
    INNER JOIN products p
      ON p.id = v.product_id
    INNER JOIN categories c
      ON c.id = p.category_id
    LEFT JOIN collections cl
      ON cl.id = p.collection_id
      AND cl.is_active = 1
    WHERE v.id IN (?)
      AND v.is_active = 1
      AND p.is_active = 1
      AND c.is_active = 1
    ${lockClause}
    `,
    [variantIds],
  );

  return rows;
}

async function insertCheckoutSession(client, data) {
  const [result] = await client.query(
    `
    INSERT INTO checkout_sessions (
      public_token,
      customer_name,
      customer_phone,
      customer_email,
      customer_language,
      shipping_city,
      shipping_address,
      customer_note,
      delivery_option_id,
      delivery_name_en_snapshot,
      delivery_name_ka_snapshot,
      delivery_price_gel,
      subtotal_amount,
      discount_amount,
      total_amount,
      currency,
      status,
      expires_at,
      stock_reserved_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.public_token,
      data.customer.customer_name,
      data.customer.customer_phone,
      data.customer.customer_email,
      data.customer.customer_language,
      data.customer.shipping_city,
      data.customer.shipping_address,
      data.customer.customer_note,
      data.delivery_option.id,
      data.delivery_option.name_en,
      data.delivery_option.name_ka,
      data.delivery_option.price_gel,
      data.subtotal_amount,
      data.discount_amount,
      data.total_amount,
      data.currency,
      data.status,
      data.expires_at,
      data.stock_reserved_at,
    ],
  );

  return result.insertId;
}

async function insertCheckoutItems(client, checkoutSessionId, items) {
  if (!items.length) {
    return;
  }

  const values = items.map((item) => [
    checkoutSessionId,
    item.product_id,
    item.variant_id,
    item.product_name_en_snapshot,
    item.product_name_ka_snapshot,
    item.product_slug_snapshot,
    item.color_name_en_snapshot,
    item.color_name_ka_snapshot,
    item.color_key_snapshot,
    item.color_hex_snapshot,
    item.size_snapshot,
    item.quantity,
    item.unit_price,
    item.line_total,
  ]);

  await client.query(
    `
    INSERT INTO checkout_items (
      checkout_session_id,
      product_id,
      variant_id,
      product_name_en_snapshot,
      product_name_ka_snapshot,
      product_slug_snapshot,
      color_name_en_snapshot,
      color_name_ka_snapshot,
      color_key_snapshot,
      color_hex_snapshot,
      size_snapshot,
      quantity,
      unit_price,
      line_total
    )
    VALUES ?
    `,
    [values],
  );
}

async function reserveVariantStock(client, variantId, quantity) {
  const [result] = await client.query(
    `
    UPDATE product_variants
    SET stock_quantity = stock_quantity - ?
    WHERE id = ?
      AND stock_quantity >= ?
      AND is_active = 1
    `,
    [quantity, variantId, quantity],
  );

  return result.affectedRows;
}

async function findCheckoutSessionByToken(
  publicToken,
  client = null,
  options = {},
) {
  const lockClause = options.lockForUpdate ? "FOR UPDATE" : "";

  const [rows] = await db(client).query(
    `
    SELECT
      id,
      public_token,
      customer_name,
      customer_phone,
      customer_email,
      customer_language,
      shipping_city,
      shipping_address,
      customer_note,
      delivery_option_id,
      delivery_name_en_snapshot,
      delivery_name_ka_snapshot,
      delivery_price_gel,
      subtotal_amount,
      discount_amount,
      total_amount,
      currency,
      status,
      expires_at,
      stock_reserved_at,
      stock_released_at,
      paid_at,
      declined_at,
      expired_at,
      created_at,
      updated_at
    FROM checkout_sessions
    WHERE public_token = ?
    LIMIT 1
    ${lockClause}
    `,
    [publicToken],
  );

  return rows[0] || null;
}

async function findCheckoutItemsBySessionId(checkoutSessionId, client = null) {
  const [rows] = await db(client).query(
    `
    SELECT
      id,
      checkout_session_id,
      product_id,
      variant_id,
      product_name_en_snapshot,
      product_name_ka_snapshot,
      product_slug_snapshot,
      color_name_en_snapshot,
      color_name_ka_snapshot,
      color_key_snapshot,
      color_hex_snapshot,
      size_snapshot,
      quantity,
      unit_price,
      line_total,
      created_at
    FROM checkout_items
    WHERE checkout_session_id = ?
    ORDER BY id ASC
    `,
    [checkoutSessionId],
  );

  return rows;
}

async function findPaymentAttemptsByCheckoutSessionId(
  checkoutSessionId,
  client = null,
) {
  const [rows] = await db(client).query(
    `
    SELECT
      id,
      checkout_session_id,
      provider,
      provider_payment_id,
      status,
      amount,
      currency,
      redirect_url,
      succeeded_at,
      declined_at,
      expired_at,
      created_at,
      updated_at
    FROM payment_attempts
    WHERE checkout_session_id = ?
    ORDER BY id DESC
    `,
    [checkoutSessionId],
  );

  return rows;
}

async function markCheckoutSessionExpired(client, checkoutSessionId, now) {
  const [result] = await client.query(
    `
    UPDATE checkout_sessions
    SET
      status = 'expired',
      stock_released_at = COALESCE(stock_released_at, ?),
      expired_at = COALESCE(expired_at, ?)
    WHERE id = ?
      AND status = 'pending'
    `,
    [now, now, checkoutSessionId],
  );

  return result.affectedRows;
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

async function markPendingPaymentAttemptsExpired(
  client,
  checkoutSessionId,
  now,
) {
  const [result] = await client.query(
    `
    UPDATE payment_attempts
    SET
      status = 'expired',
      expired_at = COALESCE(expired_at, ?)
    WHERE checkout_session_id = ?
      AND status = 'pending'
    `,
    [now, checkoutSessionId],
  );

  return result.affectedRows;
}

module.exports = {
  findActiveDeliveryOptionById,
  findActiveVariantsByIds,
  insertCheckoutSession,
  insertCheckoutItems,
  reserveVariantStock,
  findCheckoutSessionByToken,
  findCheckoutItemsBySessionId,
  findPaymentAttemptsByCheckoutSessionId,
  markCheckoutSessionExpired,
  withTransaction,
  markPendingPaymentAttemptsExpired,
};
