const ApiError = require("../../shared/ApiError");
const env = require("../../config/env");
const { createPublicToken } = require("../../shared/publicToken");
const checkoutRepository = require("./checkout.repository");
const inventoryService = require("../inventory/inventory.service");

function normalizeMoney(value) {
  return Number(value || 0);
}

function normalizeNullableString(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = String(value).trim();

  return trimmed === "" ? null : trimmed;
}

function normalizeRequiredString(value, fieldName, maxLength) {
  const trimmed = String(value || "").trim();

  if (!trimmed) {
    throw new ApiError(400, `${fieldName} is required.`);
  }

  if (trimmed.length > maxLength) {
    throw new ApiError(
      400,
      `${fieldName} must be ${maxLength} characters or less.`,
    );
  }

  return trimmed;
}

function normalizeOptionalString(value, fieldName, maxLength) {
  const trimmed = normalizeNullableString(value);

  if (trimmed && trimmed.length > maxLength) {
    throw new ApiError(
      400,
      `${fieldName} must be ${maxLength} characters or less.`,
    );
  }

  return trimmed;
}

function normalizeCustomerLanguage(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return "ka";
  }

  const language = String(value).trim().toLowerCase();

  if (!["en", "ka"].includes(language)) {
    throw new ApiError(400, "Customer language must be en or ka.");
  }

  return language;
}

function normalizePositiveInteger(value, fieldName) {
  const numberValue = Number(value);

  if (!Number.isInteger(numberValue) || numberValue <= 0) {
    throw new ApiError(400, `${fieldName} must be a positive integer.`);
  }

  return numberValue;
}

function normalizeQuantity(value) {
  const quantity = normalizePositiveInteger(value, "Item quantity");

  if (quantity > 99) {
    throw new ApiError(400, "Item quantity must be between 1 and 99.");
  }

  return quantity;
}

function getCheckoutExpiryMinutes() {
  const value = Number(env.CHECKOUT_EXPIRY_MINUTES || 15);

  if (!Number.isInteger(value) || value < 1 || value > 120) {
    return 15;
  }

  return value;
}

function addMinutes(date, minutes) {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

function normalizeCheckoutItems(items) {
  if (!Array.isArray(items)) {
    throw new ApiError(400, "Checkout items must be an array.");
  }

  if (items.length === 0) {
    throw new ApiError(400, "Checkout must contain at least one item.");
  }

  if (items.length > 50) {
    throw new ApiError(400, "Checkout cannot contain more than 50 items.");
  }

  const itemsByVariant = new Map();

  items.forEach((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new ApiError(400, `Item ${index + 1}: invalid item data.`);
    }

    const variantId = normalizePositiveInteger(
      item.variant_id,
      `Item ${index + 1}: variant_id`,
    );

    const quantity = normalizeQuantity(item.quantity);

    const currentQuantity = itemsByVariant.get(variantId) || 0;
    const nextQuantity = currentQuantity + quantity;

    if (nextQuantity > 99) {
      throw new ApiError(
        400,
        `Item ${index + 1}: total quantity for one variant cannot exceed 99.`,
      );
    }

    itemsByVariant.set(variantId, nextQuantity);
  });

  return Array.from(itemsByVariant.entries()).map(([variantId, quantity]) => ({
    variant_id: variantId,
    quantity,
  }));
}

function normalizeCustomerInput(body) {
  return {
    customer_name: normalizeRequiredString(
      body.customer_name,
      "Customer name",
      160,
    ),
    customer_phone: normalizeRequiredString(
      body.customer_phone,
      "Customer phone",
      60,
    ),
    customer_email: normalizeOptionalString(
      body.customer_email,
      "Customer email",
      255,
    ),
    customer_language: normalizeCustomerLanguage(body.customer_language),
    shipping_city: normalizeOptionalString(
      body.shipping_city,
      "Shipping city",
      120,
    ),
    shipping_address: normalizeRequiredString(
      body.shipping_address,
      "Shipping address",
      500,
    ),
    customer_note: normalizeOptionalString(
      body.customer_note,
      "Customer note",
      2000,
    ),
  };
}

function normalizeVariantRowsById(variantRows) {
  const map = new Map();

  variantRows.forEach((variant) => {
    map.set(Number(variant.variant_id), variant);
  });

  return map;
}

function buildCheckoutLineItem(item, variant) {
  const quantity = Number(item.quantity);
  const unitPrice = normalizeMoney(variant.price);
  const lineTotal = Number((unitPrice * quantity).toFixed(2));

  return {
    product_id: Number(variant.product_id),
    variant_id: Number(variant.variant_id),

    product_name_en_snapshot: variant.product_name_en,
    product_name_ka_snapshot: variant.product_name_ka,
    product_slug_snapshot: variant.product_slug,

    color_name_en_snapshot: variant.color_name_en,
    color_name_ka_snapshot: variant.color_name_ka,
    color_key_snapshot: variant.color_key,
    color_hex_snapshot: variant.color_hex,
    size_snapshot: variant.size,

    quantity,
    unit_price: unitPrice,
    line_total: lineTotal,

    current_stock_quantity: Number(variant.stock_quantity || 0),
  };
}

function shouldExpireCheckout(session, now = new Date()) {
  if (!session) {
    return false;
  }

  if (session.status !== "pending") {
    return false;
  }

  if (!session.expires_at) {
    return false;
  }

  return new Date(session.expires_at).getTime() <= now.getTime();
}

async function validateCheckoutPayload(body = {}, options = {}) {
  const customer = normalizeCustomerInput(body);

  const deliveryOptionId = normalizePositiveInteger(
    body.delivery_option_id,
    "Delivery option id",
  );

  const normalizedItems = normalizeCheckoutItems(body.items);

  const deliveryOption = await checkoutRepository.findActiveDeliveryOptionById(
    deliveryOptionId,
    options.connection || null,
  );

  if (!deliveryOption) {
    throw new ApiError(400, "Selected delivery option is not available.");
  }

  const variantIds = normalizedItems.map((item) => item.variant_id);

  const variantRows = await checkoutRepository.findActiveVariantsByIds(
    variantIds,
    options.connection || null,
    {
      lockForUpdate: Boolean(options.lockForUpdate),
    },
  );

  const variantRowsById = normalizeVariantRowsById(variantRows);

  const checkoutItems = normalizedItems.map((item) => {
    const variant = variantRowsById.get(item.variant_id);

    if (!variant) {
      throw new ApiError(
        400,
        `Variant ${item.variant_id} is not available for purchase.`,
      );
    }

    const availableStock = Number(variant.stock_quantity || 0);

    if (availableStock < item.quantity) {
      throw new ApiError(
        400,
        `Not enough stock for ${variant.product_name_en} / ${variant.color_name_en} / ${variant.size}. Available stock: ${availableStock}.`,
      );
    }

    return buildCheckoutLineItem(item, variant);
  });

  const subtotalAmount = Number(
    checkoutItems.reduce((sum, item) => sum + item.line_total, 0).toFixed(2),
  );

  const discountAmount = 0;
  const deliveryPriceGel = normalizeMoney(deliveryOption.price_gel);
  const totalAmount = Number(
    (subtotalAmount - discountAmount + deliveryPriceGel).toFixed(2),
  );

  return {
    customer,
    delivery_option: {
      id: Number(deliveryOption.id),
      name_en: deliveryOption.name_en,
      name_ka: deliveryOption.name_ka,
      price_gel: deliveryPriceGel,
    },
    items: checkoutItems,
    subtotal_amount: subtotalAmount,
    discount_amount: discountAmount,
    total_amount: totalAmount,
    currency: "GEL",
  };
}

function normalizeCheckoutSessionForResponse(
  session,
  items = [],
  payments = [],
) {
  return {
    ...session,
    delivery_price_gel: normalizeMoney(session.delivery_price_gel),
    subtotal_amount: normalizeMoney(session.subtotal_amount),
    discount_amount: normalizeMoney(session.discount_amount),
    total_amount: normalizeMoney(session.total_amount),
    is_expired: session.status === "expired",
    is_payable: session.status === "pending",
    items: items.map((item) => ({
      ...item,
      quantity: Number(item.quantity || 0),
      unit_price: normalizeMoney(item.unit_price),
      line_total: normalizeMoney(item.line_total),
    })),
    payment_attempts: payments.map((payment) => ({
      ...payment,
      amount: normalizeMoney(payment.amount),
    })),
  };
}

async function reserveCheckoutStock(connection, items) {
  for (const item of items) {
    const affectedRows = await checkoutRepository.reserveVariantStock(
      connection,
      item.variant_id,
      item.quantity,
    );

    if (affectedRows !== 1) {
      throw new ApiError(
        409,
        `Stock changed while creating checkout for variant ${item.variant_id}. Please try again.`,
      );
    }
  }
}

async function expireCheckoutIfNeeded(publicToken) {
  return checkoutRepository.withTransaction(async (connection) => {
    const session = await checkoutRepository.findCheckoutSessionByToken(
      publicToken,
      connection,
      {
        lockForUpdate: true,
      },
    );

    if (!session) {
      throw new ApiError(404, "Checkout session not found.");
    }

    const now = new Date();

    if (!shouldExpireCheckout(session, now)) {
      return session;
    }

    if (!session.stock_released_at) {
      await inventoryService.releaseCheckoutStock(connection, session.id);
    }

    await checkoutRepository.markPendingPaymentAttemptsExpired(
      connection,
      session.id,
      now,
    );

    await checkoutRepository.markCheckoutSessionExpired(
      connection,
      session.id,
      now,
    );

    return checkoutRepository.findCheckoutSessionByToken(
      publicToken,
      connection,
    );
  });
}
async function createCheckoutSession(body) {
  const publicToken = createPublicToken();
  const now = new Date();
  const expiresAt = addMinutes(now, getCheckoutExpiryMinutes());

  const createdPublicToken = await checkoutRepository.withTransaction(
    async (connection) => {
      const validatedCheckout = await validateCheckoutPayload(body, {
        connection,
        lockForUpdate: true,
      });

      await reserveCheckoutStock(connection, validatedCheckout.items);

      const checkoutSessionId = await checkoutRepository.insertCheckoutSession(
        connection,
        {
          ...validatedCheckout,
          public_token: publicToken,
          status: "pending",
          expires_at: expiresAt,
          stock_reserved_at: now,
        },
      );

      await checkoutRepository.insertCheckoutItems(
        connection,
        checkoutSessionId,
        validatedCheckout.items,
      );

      return publicToken;
    },
  );

  return getCheckoutSessionByToken(createdPublicToken);
}

async function getCheckoutSessionByToken(publicToken) {
  const session = await expireCheckoutIfNeeded(publicToken);

  const [items, payments] = await Promise.all([
    checkoutRepository.findCheckoutItemsBySessionId(session.id),
    checkoutRepository.findPaymentAttemptsByCheckoutSessionId(session.id),
  ]);

  return normalizeCheckoutSessionForResponse(session, items, payments);
}

module.exports = {
  createCheckoutSession,
  getCheckoutSessionByToken,
  validateCheckoutPayload,
  shouldExpireCheckout,
};
