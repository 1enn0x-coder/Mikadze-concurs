const pool = require("../../config/db");

async function findPublicOrderForTracking(orderNumber) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      order_number,
      public_token,
      created_at,
      updated_at,
      customer_name,
      customer_phone,
      customer_language,
      shipping_city,
      shipping_method,
      shipping_amount,
      delivery_option_id,
      delivery_name_en_snapshot,
      delivery_name_ka_snapshot,
      delivery_price_gel,
      subtotal_amount,
      discount_amount,
      total_amount,
      currency,
      payment_method,
      payment_status,
      order_status
    FROM orders
    WHERE order_number = ?
    LIMIT 1
    `,
    [orderNumber],
  );

  return rows[0] || null;
}

async function findPublicOrderByToken(publicToken) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      order_number,
      public_token,
      created_at,
      updated_at,
      customer_name,
      customer_language,
      shipping_city,
      shipping_method,
      shipping_amount,
      delivery_option_id,
      delivery_name_en_snapshot,
      delivery_name_ka_snapshot,
      delivery_price_gel,
      subtotal_amount,
      discount_amount,
      total_amount,
      currency,
      payment_method,
      payment_status,
      order_status
    FROM orders
    WHERE public_token = ?
    LIMIT 1
    `,
    [publicToken],
  );

  return rows[0] || null;
}

async function findPublicItemsForOrder(orderId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      product_id,
      variant_id,
      product_name_en_snapshot,
      product_name_ka_snapshot,
      color_name_en_snapshot,
      color_name_ka_snapshot,
      size_snapshot,
      quantity,
      unit_price,
      line_total
    FROM order_items
    WHERE order_id = ?
    ORDER BY id ASC
    `,
    [orderId],
  );

  return rows;
}

async function findPublicPaymentForOrder(orderId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      provider,
      provider_payment_id,
      status,
      amount,
      currency,
      created_at,
      updated_at
    FROM payments
    WHERE order_id = ?
    ORDER BY id DESC
    LIMIT 1
    `,
    [orderId],
  );

  return rows[0] || null;
}

async function findPublicRequestsForOrder(orderId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      request_type,
      status,
      customer_reason,
      admin_response,
      requested_at,
      reviewed_at,
      created_at,
      updated_at
    FROM order_requests
    WHERE order_id = ?
    ORDER BY requested_at DESC, id DESC
    `,
    [orderId],
  );

  return rows;
}

module.exports = {
  findPublicOrderForTracking,
  findPublicOrderByToken,
  findPublicItemsForOrder,
  findPublicPaymentForOrder,
  findPublicRequestsForOrder,
};
