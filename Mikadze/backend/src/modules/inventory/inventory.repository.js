const pool = require("../../config/db");

function db(client = null) {
  return client || pool;
}

async function findStockItemsForOrder(connection, orderId) {
  const [rows] = await connection.query(
    `
    SELECT
      variant_id,
      SUM(quantity) AS quantity
    FROM order_items
    WHERE order_id = ?
      AND variant_id IS NOT NULL
    GROUP BY variant_id
    `,
    [orderId],
  );

  return rows;
}

async function restoreVariantStock(connection, variantId, quantity) {
  const [result] = await connection.query(
    `
    UPDATE product_variants
    SET stock_quantity = stock_quantity + ?
    WHERE id = ?
    `,
    [quantity, variantId],
  );

  return result.affectedRows;
}

async function releaseStockForCheckoutSession(client, checkoutSessionId) {
  const [result] = await db(client).query(
    `
    UPDATE product_variants v
    INNER JOIN checkout_items ci
      ON ci.variant_id = v.id
    SET v.stock_quantity = v.stock_quantity + ci.quantity
    WHERE ci.checkout_session_id = ?
    `,
    [checkoutSessionId],
  );

  return result.affectedRows;
}

module.exports = {
  findStockItemsForOrder,
  restoreVariantStock,
  releaseStockForCheckoutSession,
};
