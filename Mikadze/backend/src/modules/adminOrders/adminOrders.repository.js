const pool = require("../../config/db");

async function withTransaction(work) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const result = await work(connection);

    await connection.commit();

    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

function buildAdminOrdersWhere(filters = {}) {
  const {
    search = "",
    orderStatus = "",
    paymentStatus = "",
    provider = "",
  } = filters;

  let whereSql = "WHERE 1 = 1";
  const params = [];

  if (search) {
    const like = `%${search}%`;

    whereSql += `
      AND (
        CAST(o.id AS CHAR) LIKE ?
        OR o.order_number LIKE ?
        OR COALESCE(o.customer_name, '') LIKE ?
        OR COALESCE(o.customer_phone, '') LIKE ?
        OR COALESCE(o.customer_email, '') LIKE ?
        OR COALESCE(o.shipping_city, '') LIKE ?
        OR COALESCE(p.provider_payment_id, '') LIKE ?
      )
    `;

    params.push(like, like, like, like, like, like, like);
  }

  if (orderStatus) {
    whereSql += " AND o.order_status = ?";
    params.push(orderStatus);
  }

  if (paymentStatus) {
    whereSql += " AND o.payment_status = ?";
    params.push(paymentStatus);
  }

  if (provider) {
    whereSql += " AND p.provider = ?";
    params.push(provider);
  }

  return {
    whereSql,
    params,
  };
}

async function findAdminOrders(filters = {}) {
  const limit = Number(filters.limit || 20);
  const offset = Number(filters.offset || 0);

  const { whereSql, params } = buildAdminOrdersWhere(filters);

  const [rows] = await pool.query(
    `
    SELECT
      o.id,
      o.order_number,
      o.public_token,
      o.checkout_session_id,
      o.payment_attempt_id,
      o.created_at,
      o.updated_at,

      o.customer_name,
      o.customer_phone,
      o.customer_email,
      o.customer_language,

      o.shipping_city,
      o.shipping_address,
      o.shipping_method,
      o.shipping_amount,

      o.delivery_option_id,
      o.delivery_name_en_snapshot,
      o.delivery_name_ka_snapshot,
      o.delivery_price_gel,

      o.subtotal_amount,
      o.discount_amount,
      o.total_amount,
      o.currency,

      o.payment_method,
      o.payment_status,
      o.order_status,

      p.id AS latest_payment_id,
      p.provider AS payment_provider,
      p.provider_payment_id,
      p.status AS latest_payment_status,
      p.amount AS latest_payment_amount,

      (
        SELECT COUNT(*)
        FROM order_items oi
        WHERE oi.order_id = o.id
      ) AS items_count,

      (
        SELECT COUNT(*)
        FROM order_requests req
        WHERE req.order_id = o.id
      ) AS requests_count,

      (
        SELECT COUNT(*)
        FROM order_requests req
        WHERE req.order_id = o.id
          AND req.status = 'pending'
      ) AS pending_requests_count

    FROM orders o
    LEFT JOIN payments p
      ON p.id = (
        SELECT MAX(p2.id)
        FROM payments p2
        WHERE p2.order_id = o.id
      )
    ${whereSql}
    ORDER BY o.created_at DESC, o.id DESC
    LIMIT ? OFFSET ?
    `,
    [...params, limit, offset],
  );

  return rows;
}

async function countAdminOrders(filters = {}) {
  const { whereSql, params } = buildAdminOrdersWhere(filters);

  const [rows] = await pool.query(
    `
    SELECT COUNT(*) AS total
    FROM orders o
    LEFT JOIN payments p
      ON p.id = (
        SELECT MAX(p2.id)
        FROM payments p2
        WHERE p2.order_id = o.id
      )
    ${whereSql}
    `,
    params,
  );

  return Number(rows[0]?.total || 0);
}

async function findAdminOrderById(orderId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      order_number,
      public_token,
      checkout_session_id,
      payment_attempt_id,
      created_at,
      updated_at,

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
    FROM orders
    WHERE id = ?
    LIMIT 1
    `,
    [orderId],
  );

  return rows[0] || null;
}

async function findAdminOrderForUpdate(connection, orderId) {
  const [rows] = await connection.query(
    `
    SELECT
      id,
      order_status,
      payment_status
    FROM orders
    WHERE id = ?
    LIMIT 1
    FOR UPDATE
    `,
    [orderId],
  );

  return rows[0] || null;
}

async function findLatestPaymentForOrder(orderId) {
  const [rows] = await pool.query(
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

async function findPaymentsForOrder(orderId) {
  const [rows] = await pool.query(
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
    `,
    [orderId],
  );

  return rows;
}

async function findPaymentAttemptsForCheckout(checkoutSessionId) {
  if (!checkoutSessionId) {
    return [];
  }

  const [rows] = await pool.query(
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

async function findItemsForOrder(orderId) {
  const [rows] = await pool.query(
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

async function findRequestsForOrder(orderId) {
  const [rows] = await pool.query(
    `
    SELECT
      req.id,
      req.order_id,
      req.request_type,
      req.status,
      req.customer_reason,
      req.admin_response,
      req.reviewed_by_admin_id,
      a.name AS reviewed_by_admin_name,
      a.email AS reviewed_by_admin_email,
      req.requested_at,
      req.reviewed_at,
      req.created_at,
      req.updated_at
    FROM order_requests req
    LEFT JOIN admins a
      ON a.id = req.reviewed_by_admin_id
    WHERE req.order_id = ?
    ORDER BY req.requested_at DESC, req.id DESC
    `,
    [orderId],
  );

  return rows;
}

async function updateOrderStatus(connection, orderId, orderStatus) {
  const [result] = await connection.query(
    `
    UPDATE orders
    SET order_status = ?
    WHERE id = ?
    `,
    [orderStatus, orderId],
  );

  return result.affectedRows;
}

module.exports = {
  withTransaction,
  findAdminOrders,
  countAdminOrders,
  findAdminOrderById,
  findAdminOrderForUpdate,
  findLatestPaymentForOrder,
  findPaymentsForOrder,
  findPaymentAttemptsForCheckout,
  findItemsForOrder,
  findRequestsForOrder,
  updateOrderStatus,
};
