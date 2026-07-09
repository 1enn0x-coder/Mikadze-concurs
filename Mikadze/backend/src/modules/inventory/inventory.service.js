const ApiError = require("../../shared/ApiError");
const inventoryRepository = require("./inventory.repository");

function normalizePositiveInteger(value) {
  const number = Number(value);

  if (!Number.isInteger(number) || number <= 0) {
    return null;
  }

  return number;
}

async function restoreOrderStock(connection, orderId) {
  const stockItems = await inventoryRepository.findStockItemsForOrder(
    connection,
    orderId,
  );

  for (const item of stockItems) {
    const variantId = normalizePositiveInteger(item.variant_id);
    const quantity = normalizePositiveInteger(item.quantity);

    if (!variantId || !quantity) {
      throw new ApiError(500, "Order contains invalid stock restoration data.");
    }

    const affectedRows = await inventoryRepository.restoreVariantStock(
      connection,
      variantId,
      quantity,
    );

    if (affectedRows !== 1) {
      throw new ApiError(
        409,
        "Could not restore stock for variant " + variantId + ".",
      );
    }
  }

  return {
    restored_items_count: stockItems.length,
  };
}

async function releaseCheckoutStock(connection, checkoutSessionId) {
  const affectedRows = await inventoryRepository.releaseStockForCheckoutSession(
    connection,
    checkoutSessionId,
  );

  return {
    affected_rows: affectedRows,
  };
}

module.exports = {
  restoreOrderStock,
  releaseCheckoutStock,
};
