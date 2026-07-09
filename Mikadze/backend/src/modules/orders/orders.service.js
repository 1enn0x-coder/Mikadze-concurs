const ApiError = require("../../shared/ApiError");
const ordersRepository = require("./orders.repository");

const CANCELLATION_ALLOWED_STATUSES = ["new", "confirmed", "processing"];
const RETURN_ALLOWED_STATUSES = ["delivered"];

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizeMoney(value) {
  return Number(Number(value || 0).toFixed(2));
}

function normalizeOrderItem(item) {
  return {
    ...item,
    quantity: Number(item.quantity || 0),
    unit_price: normalizeMoney(item.unit_price),
    line_total: normalizeMoney(item.line_total),

    product_name:
      item.product_name_en_snapshot || item.product_name_ka_snapshot || "",
    color: item.color_name_en_snapshot || item.color_name_ka_snapshot || "",
    size: item.size_snapshot || "",
  };
}

function normalizePayment(payment) {
  if (!payment) {
    return null;
  }

  return {
    ...payment,
    amount: normalizeMoney(payment.amount),
  };
}

function normalizeRequest(request) {
  return {
    ...request,
    id: Number(request.id),
  };
}

function buildRequestAvailability(order, requests = []) {
  const pendingRequest =
    requests.find((request) => request.status === "pending") || null;

  const hasPendingRequest = Boolean(pendingRequest);

  const orderStatus = order.order_status;
  const paymentStatus = order.payment_status;

  const baseBlockedReason = hasPendingRequest
    ? "There is already a pending request for this order."
    : null;

  let cancellationReason = null;

  if (baseBlockedReason) {
    cancellationReason = baseBlockedReason;
  } else if (paymentStatus !== "paid") {
    cancellationReason =
      "Cancellation request is available only for paid orders.";
  } else if (!CANCELLATION_ALLOWED_STATUSES.includes(orderStatus)) {
    cancellationReason =
      "Cancellation request is available only before the order is shipped or completed.";
  }

  let returnReason = null;

  if (baseBlockedReason) {
    returnReason = baseBlockedReason;
  } else if (paymentStatus !== "paid") {
    returnReason = "Return request is available only for paid orders.";
  } else if (!RETURN_ALLOWED_STATUSES.includes(orderStatus)) {
    returnReason = "Return request is available only after delivery.";
  }

  return {
    has_pending_request: hasPendingRequest,
    pending_request: pendingRequest ? normalizeRequest(pendingRequest) : null,
    cancellation: {
      can_request: !cancellationReason,
      reason: cancellationReason,
    },
    return: {
      can_request: !returnReason,
      reason: returnReason,
    },
  };
}

function normalizePublicOrder(order, items, payment = null, requests = []) {
  const deliveryPrice = normalizeMoney(
    order.delivery_price_gel ?? order.shipping_amount,
  );

  const shippingAmount = normalizeMoney(order.shipping_amount ?? deliveryPrice);
  const normalizedRequests = requests.map(normalizeRequest);

  return {
    ...order,
    subtotal_amount: normalizeMoney(order.subtotal_amount),
    shipping_amount: shippingAmount,
    delivery_price_gel: deliveryPrice,
    discount_amount: normalizeMoney(order.discount_amount),
    total_amount: normalizeMoney(order.total_amount),
    is_paid: order.payment_status === "paid",
    is_cancelled: order.order_status === "cancelled",
    is_delivered: order.order_status === "delivered",
    delivery: {
      delivery_option_id: order.delivery_option_id || null,
      name_en: order.delivery_name_en_snapshot || null,
      name_ka: order.delivery_name_ka_snapshot || null,
      price_gel: deliveryPrice,
      shipping_method: order.shipping_method,
    },
    items: items.map(normalizeOrderItem),
    payment: normalizePayment(payment),
    requests: normalizedRequests,
    request_availability: buildRequestAvailability(order, normalizedRequests),
  };
}

function normalizePhoneForComparison(value) {
  let digits = String(value || "").replace(/\D/g, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (/^0[5-9]\d{8}$/.test(digits)) {
    return `995${digits.slice(1)}`;
  }

  if (/^[5-9]\d{8}$/.test(digits)) {
    return `995${digits}`;
  }

  return digits;
}

async function getPublicOrderForTracking(orderNumber, customerPhone) {
  const normalizedOrderNumber = normalizeText(orderNumber).toUpperCase();
  const order = await ordersRepository.findPublicOrderForTracking(
    normalizedOrderNumber,
  );

  const suppliedPhone = normalizePhoneForComparison(customerPhone);
  const storedPhone = normalizePhoneForComparison(order?.customer_phone);

  if (!order || !suppliedPhone || suppliedPhone !== storedPhone) {
    throw new ApiError(404, "Order not found");
  }

  const {
    customer_phone: _privatePhone,
    public_token: _privateToken,
    ...publicOrder
  } = order;

  const [items, payment, requests] = await Promise.all([
    ordersRepository.findPublicItemsForOrder(order.id),
    ordersRepository.findPublicPaymentForOrder(order.id),
    ordersRepository.findPublicRequestsForOrder(order.id),
  ]);

  return normalizePublicOrder(publicOrder, items, payment, requests);
}

async function getPublicOrderConfirmation(publicToken) {
  const token = normalizeText(publicToken).toLowerCase();

  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(400, "Order confirmation token format is invalid.");
  }

  const order = await ordersRepository.findPublicOrderByToken(token);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const [items, payment, requests] = await Promise.all([
    ordersRepository.findPublicItemsForOrder(order.id),
    ordersRepository.findPublicPaymentForOrder(order.id),
    ordersRepository.findPublicRequestsForOrder(order.id),
  ]);

  return normalizePublicOrder(order, items, payment, requests);
}

module.exports = {
  getPublicOrderForTracking,
  getPublicOrderConfirmation,
};
