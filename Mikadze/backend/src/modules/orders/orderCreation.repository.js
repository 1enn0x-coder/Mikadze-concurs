const pool = require("../../config/db");

function db(client = null) {
  return client || pool;
}

async function findOrderByCheckoutSessionId(checkoutSessionId, client = null) {
  const [rows] = await db(client).query(
    `
    SELECT
      id,
      order_number,
      public_token,
      checkout_session_id,
      payment_attempt_id,
      customer_name,
      customer_phone,
      customer_email,
      customer_language,
      shipping_city,
      shipping_address,
      shipping_method,
      shipping_amount,
      delivery_option_id,
      delivery_name_en_snapshot,
      delivery_name_ka_snapshot,
      delivery_price_gel,
      notes,
      subtotal_amount,
      discount_amount,
      total_amount,
      currency,
      payment_method,
      payment_status,
      order_status,
      created_at,
      updated_at
    FROM orders
    WHERE checkout_session_id = ?
    LIMIT 1
    `,
    [checkoutSessionId],
  );

  return rows[0] || null;
}

async function findOrderByPaymentAttemptId(paymentAttemptId, client = null) {
  const [rows] = await db(client).query(
    `
    SELECT
      id,
      order_number,
      public_token,
      checkout_session_id,
      payment_attempt_id,
      customer_name,
      customer_phone,
      customer_email,
      customer_language,
      shipping_city,
      shipping_address,
      shipping_method,
      shipping_amount,
      delivery_option_id,
      delivery_name_en_snapshot,
      delivery_name_ka_snapshot,
      delivery_price_gel,
      notes,
      subtotal_amount,
      discount_amount,
      total_amount,
      currency,
      payment_method,
      payment_status,
      order_status,
      created_at,
      updated_at
    FROM orders
    WHERE payment_attempt_id = ?
    LIMIT 1
    `,
    [paymentAttemptId],
  );

  return rows[0] || null;
}

async function findOrderItemsByOrderId(orderId, client = null) {
  const [rows] = await db(client).query(
    `
    SELECT
      id,
      order_id,
      product_id,
      variant_id,
      product_name_en_snapshot,
      product_name_ka_snapshot,
      color_name_en_snapshot,
      color_name_ka_snapshot,
      size_snapshot,
      quantity,
      unit_price,
      line_total,
      created_at
    FROM order_items
    WHERE order_id = ?
    ORDER BY id ASC
    `,
    [orderId],
  );

  return rows;
}

async function insertOrderFromCheckout(client, order) {
  const [result] = await client.query(
    `
    INSERT INTO orders (
      order_number,
      public_token,
      checkout_session_id,
      payment_attempt_id,
      customer_name,
      customer_phone,
      customer_email,
      customer_language,
      shipping_city,
      shipping_address,
      shipping_method,
      shipping_amount,
      delivery_option_id,
      delivery_name_en_snapshot,
      delivery_name_ka_snapshot,
      delivery_price_gel,
      notes,
      subtotal_amount,
      discount_amount,
      total_amount,
      currency,
      payment_method,
      payment_status,
      order_status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'demo', 'paid', 'new')
    `,
    [
      order.order_number,
      order.public_token,
      order.checkout_session_id,
      order.payment_attempt_id,
      order.customer_name,
      order.customer_phone,
      order.customer_email,
      order.customer_language,
      order.shipping_city,
      order.shipping_address,
      order.shipping_method,
      order.shipping_amount,
      order.delivery_option_id,
      order.delivery_name_en_snapshot,
      order.delivery_name_ka_snapshot,
      order.delivery_price_gel,
      order.notes,
      order.subtotal_amount,
      order.discount_amount,
      order.total_amount,
      order.currency,
    ],
  );

  return result.insertId;
}

async function insertOrderItemsFromCheckoutItems(
  client,
  orderId,
  checkoutItems,
) {
  if (!checkoutItems.length) {
    return;
  }

  const values = checkoutItems.map((item) => [
    orderId,
    item.product_id,
    item.variant_id,
    item.product_name_en_snapshot,
    item.product_name_ka_snapshot,
    item.color_name_en_snapshot,
    item.color_name_ka_snapshot,
    item.size_snapshot,
    item.quantity,
    item.unit_price,
    item.line_total,
  ]);

  await client.query(
    `
    INSERT INTO order_items (
      order_id,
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
    )
    VALUES ?
    `,
    [values],
  );
}

async function insertPaidOrderPayment(client, data) {
  const [result] = await client.query(
    `
    INSERT INTO payments (
      order_id,
      provider,
      provider_payment_id,
      status,
      amount,
      currency,
      redirect_url,
      raw_request_json,
      raw_response_json
    )
    VALUES (?, 'demo', ?, 'paid', ?, ?, ?, ?, ?)
    `,
    [
      data.order_id,
      data.provider_payment_id,
      data.amount,
      data.currency,
      data.redirect_url,
      data.raw_request_json,
      data.raw_response_json,
    ],
  );

  return result.insertId;
}

async function findLatestOrderPayment(orderId, client = null) {
  const [rows] = await db(client).query(
    `
    SELECT
      id,
      order_id,
      provider,
      provider_payment_id,
      status,
      amount,
      currency,
      redirect_url,
      raw_request_json,
      raw_response_json,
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

module.exports = {
  findOrderByCheckoutSessionId,
  findOrderByPaymentAttemptId,
  findOrderItemsByOrderId,
  insertOrderFromCheckout,
  insertOrderItemsFromCheckoutItems,
  insertPaidOrderPayment,
  findLatestOrderPayment,
};
