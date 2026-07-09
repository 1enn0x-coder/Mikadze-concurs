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

async function findOrderByPublicTokenForUpdate(connection, publicToken) {
  const [rows] = await connection.query(
    `
    SELECT
      id,
      order_number,
      public_token,
      customer_name,
      customer_language,
      payment_status,
      order_status,
      created_at,
      updated_at
    FROM orders
    WHERE public_token = ?
    LIMIT 1
    FOR UPDATE
    `,
    [publicToken],
  );

  return rows[0] || null;
}

async function findPendingRequestForOrder(connection, orderId) {
  const [rows] = await connection.query(
    `
    SELECT
      id,
      order_id,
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
      AND status = 'pending'
    ORDER BY requested_at DESC, id DESC
    LIMIT 1
    `,
    [orderId],
  );

  return rows[0] || null;
}

async function insertOrderRequest(connection, data) {
  const [result] = await connection.query(
    `
    INSERT INTO order_requests (
      order_id,
      request_type,
      status,
      customer_reason,
      requested_at
    )
    VALUES (?, ?, 'pending', ?, NOW())
    `,
    [data.order_id, data.request_type, data.customer_reason],
  );

  return result.insertId;
}

async function findOrderRequestById(connection, requestId) {
  const [rows] = await connection.query(
    `
    SELECT
      id,
      order_id,
      request_type,
      status,
      customer_reason,
      admin_response,
      reviewed_by_admin_id,
      requested_at,
      reviewed_at,
      created_at,
      updated_at
    FROM order_requests
    WHERE id = ?
    LIMIT 1
    `,
    [requestId],
  );

  return rows[0] || null;
}

async function findPublicRequestsForOrder(orderId) {
  const [rows] = await pool.query(
    `
    SELECT
      id,
      order_id,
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

async function findAdminRequestForUpdate(connection, requestId) {
  const [rows] = await connection.query(
    `
    SELECT
      req.id,
      req.order_id,
      req.request_type,
      req.status,
      req.customer_reason,
      req.admin_response,
      req.reviewed_by_admin_id,
      req.requested_at,
      req.reviewed_at,
      req.created_at,
      req.updated_at,

      o.order_number,
      o.public_token,
      o.payment_status,
      o.order_status
    FROM order_requests req
    INNER JOIN orders o
      ON o.id = req.order_id
    WHERE req.id = ?
    LIMIT 1
    FOR UPDATE
    `,
    [requestId],
  );

  return rows[0] || null;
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

async function updateOrderRequestReview(connection, data) {
  const [result] = await connection.query(
    `
    UPDATE order_requests
    SET
      status = ?,
      admin_response = ?,
      reviewed_by_admin_id = ?,
      reviewed_at = NOW()
    WHERE id = ?
      AND status = 'pending'
    `,
    [
      data.status,
      data.admin_response,
      data.reviewed_by_admin_id,
      data.request_id,
    ],
  );

  return result.affectedRows;
}

module.exports = {
  withTransaction,
  findOrderByPublicTokenForUpdate,
  findPendingRequestForOrder,
  insertOrderRequest,
  findOrderRequestById,
  findPublicRequestsForOrder,
  findAdminRequestForUpdate,
  updateOrderStatus,
  updateOrderRequestReview,
};
