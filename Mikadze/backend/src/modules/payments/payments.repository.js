const pool = require("../../config/db");

function db(client) {
  return client || pool;
}

async function findPaymentAttemptByProviderPaymentId(
  providerPaymentId,
  client = null,
  options = {},
) {
  const lockClause = options.lockForUpdate ? "FOR UPDATE" : "";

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
    WHERE provider_payment_id = ?
    LIMIT 1
    ${lockClause}
    `,
    [providerPaymentId],
  );

  return rows[0] || null;
}

async function findLatestPendingPaymentAttemptForCheckout(checkoutSessionId) {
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
      AND status = 'pending'
    ORDER BY id DESC
    LIMIT 1
    `,
    [checkoutSessionId],
  );

  return rows[0] || null;
}

async function insertPaymentAttempt(data) {
  const [result] = await pool.query(
    `
    INSERT INTO payment_attempts (
      checkout_session_id,
      provider,
      provider_payment_id,
      status,
      amount,
      currency,
      redirect_url
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.checkout_session_id,
      data.provider,
      data.provider_payment_id,
      data.status,
      data.amount,
      data.currency,
      data.redirect_url,
    ],
  );

  return findPaymentAttemptByProviderPaymentId(data.provider_payment_id);
}

async function findCheckoutSessionById(
  checkoutSessionId,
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
    WHERE id = ?
    LIMIT 1
    ${lockClause}
    `,
    [checkoutSessionId],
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

async function markCheckoutSessionDeclined(client, checkoutSessionId, now) {
  const [result] = await client.query(
    `
    UPDATE checkout_sessions
    SET
      status = 'declined',
      stock_released_at = COALESCE(stock_released_at, ?),
      declined_at = COALESCE(declined_at, ?)
    WHERE id = ?
      AND status = 'pending'
    `,
    [now, now, checkoutSessionId],
  );

  return result.affectedRows;
}

async function markPaymentAttemptDeclined(client, providerPaymentId, now) {
  const [result] = await client.query(
    `
    UPDATE payment_attempts
    SET
      status = 'declined',
      declined_at = COALESCE(declined_at, ?)
    WHERE provider_payment_id = ?
      AND status = 'pending'
    `,
    [now, providerPaymentId],
  );

  return result.affectedRows;
}

async function markPaymentAttemptSucceeded(client, providerPaymentId, now) {
  const [result] = await client.query(
    `
    UPDATE payment_attempts
    SET
      status = 'succeeded',
      succeeded_at = COALESCE(succeeded_at, ?)
    WHERE provider_payment_id = ?
      AND status = 'pending'
    `,
    [now, providerPaymentId],
  );

  return result.affectedRows;
}

async function markCheckoutSessionPaid(client, checkoutSessionId, now) {
  const [result] = await client.query(
    `
    UPDATE checkout_sessions
    SET
      status = 'paid',
      paid_at = COALESCE(paid_at, ?)
    WHERE id = ?
      AND status = 'pending'
    `,
    [now, checkoutSessionId],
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

async function markPaymentAttemptExpired(client, providerPaymentId, now) {
  const [result] = await client.query(
    `
    UPDATE payment_attempts
    SET
      status = 'expired',
      expired_at = COALESCE(expired_at, ?)
    WHERE provider_payment_id = ?
      AND status = 'pending'
    `,
    [now, providerPaymentId],
  );

  return result.affectedRows;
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

module.exports = {
  findPaymentAttemptByProviderPaymentId,
  findLatestPendingPaymentAttemptForCheckout,
  insertPaymentAttempt,
  findCheckoutSessionById,
  findCheckoutItemsBySessionId,
  markCheckoutSessionDeclined,
  markPaymentAttemptDeclined,
  markPaymentAttemptSucceeded,
  markCheckoutSessionPaid,
  withTransaction,
  markPaymentAttemptExpired,
  markCheckoutSessionExpired,
};
