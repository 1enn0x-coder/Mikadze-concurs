const ApiError = require("../../shared/ApiError");
const adminOrdersRepository = require("./adminOrders.repository");
const inventoryService = require("../inventory/inventory.service");
const { ALLOWED_ORDER_STATUSES } = require("./adminOrders.validation");

const FINAL_ORDER_STATUSES = new Set(["cancelled", "returned"]);

const SAFE_ORDER_TRANSITIONS = {
  new: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

const STATUSES_THAT_RESTORE_STOCK = new Set(["cancelled", "returned"]);

function normalizeMoney(value) {
  return Number(Number(value || 0).toFixed(2));
}

function normalizePositiveInteger(value, fallback) {
  const number = Number(value);

  if (!Number.isInteger(number) || number <= 0) {
    return fallback;
  }

  return number;
}

function normalizeAdminOrdersFilters(query = {}) {
  const page = normalizePositiveInteger(query.page, 1);
  const requestedLimit = normalizePositiveInteger(query.limit, 20);
  const limit = Math.min(requestedLimit, 100);

  return {
    search: String(query.search || "").trim(),
    orderStatus: String(query.orderStatus || query.order_status || "").trim(),
    paymentStatus: String(
      query.paymentStatus || query.payment_status || "",
    ).trim(),
    provider: String(query.provider || "").trim(),
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

function normalizePayment(payment) {
  if (!payment) {
    return null;
  }

  return {
    ...payment,
    amount: normalizeMoney(payment.amount),

    payment_id: payment.provider_payment_id,
  };
}

function normalizePaymentAttempt(paymentAttempt) {
  return {
    ...paymentAttempt,
    amount: normalizeMoney(paymentAttempt.amount),
  };
}

function normalizeRequest(request) {
  return {
    ...request,
    id: Number(request.id),
    order_id: Number(request.order_id),
    reviewed_by_admin_id: request.reviewed_by_admin_id
      ? Number(request.reviewed_by_admin_id)
      : null,
  };
}

function normalizeOrderListItem(row) {
  const deliveryPrice = normalizeMoney(
    row.delivery_price_gel ?? row.shipping_amount,
  );

  return {
    ...row,
    items_count: Number(row.items_count || 0),
    requests_count: Number(row.requests_count || 0),
    pending_requests_count: Number(row.pending_requests_count || 0),

    subtotal_amount: normalizeMoney(row.subtotal_amount),
    shipping_amount: normalizeMoney(row.shipping_amount),
    delivery_price_gel: deliveryPrice,
    discount_amount: normalizeMoney(row.discount_amount),
    total_amount: normalizeMoney(row.total_amount),
    latest_payment_amount: normalizeMoney(row.latest_payment_amount),

    delivery: {
      delivery_option_id: row.delivery_option_id || null,
      name_en: row.delivery_name_en_snapshot || null,
      name_ka: row.delivery_name_ka_snapshot || null,
      price_gel: deliveryPrice,
      shipping_method: row.shipping_method,
    },

    latest_payment: row.latest_payment_id
      ? {
          id: row.latest_payment_id,
          provider: row.payment_provider,
          provider_payment_id: row.provider_payment_id,
          status: row.latest_payment_status,
          amount: normalizeMoney(row.latest_payment_amount),
        }
      : null,

    payment_id: row.provider_payment_id,
  };
}

function normalizeOrderDetails(order) {
  const deliveryPrice = normalizeMoney(
    order.delivery_price_gel ?? order.shipping_amount,
  );

  return {
    ...order,
    subtotal_amount: normalizeMoney(order.subtotal_amount),
    shipping_amount: normalizeMoney(order.shipping_amount),
    delivery_price_gel: deliveryPrice,
    discount_amount: normalizeMoney(order.discount_amount),
    total_amount: normalizeMoney(order.total_amount),

    delivery: {
      delivery_option_id: order.delivery_option_id || null,
      name_en: order.delivery_name_en_snapshot || null,
      name_ka: order.delivery_name_ka_snapshot || null,
      price_gel: deliveryPrice,
      shipping_method: order.shipping_method,
    },
  };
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

function buildPagination(total, filters) {
  const totalPages = Math.max(1, Math.ceil(total / filters.limit));

  return {
    page: filters.page,
    limit: filters.limit,
    total,
    total_pages: totalPages,
    has_next_page: filters.page < totalPages,
    has_previous_page: filters.page > 1,
  };
}

function getAllowedNextStatuses(currentStatus) {
  return SAFE_ORDER_TRANSITIONS[currentStatus] || [];
}

function validateStatusTransition(currentStatus, nextStatus) {
  if (currentStatus === nextStatus) {
    return {
      isSameStatus: true,
    };
  }

  if (FINAL_ORDER_STATUSES.has(currentStatus)) {
    throw new ApiError(
      400,
      `Order is already ${currentStatus} and cannot be changed.`,
    );
  }

  const allowedNextStatuses = getAllowedNextStatuses(currentStatus);

  if (!allowedNextStatuses.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Invalid order status transition from "${currentStatus}" to "${nextStatus}". Allowed next status: ${
        allowedNextStatuses.length ? allowedNextStatuses.join(", ") : "none"
      }.`,
    );
  }

  return {
    isSameStatus: false,
  };
}

async function getAdminOrders(query) {
  const filters = normalizeAdminOrdersFilters(query);

  const [orders, total] = await Promise.all([
    adminOrdersRepository.findAdminOrders(filters),
    adminOrdersRepository.countAdminOrders(filters),
  ]);

  return {
    orders: orders.map(normalizeOrderListItem),
    pagination: buildPagination(total, filters),
    filters: {
      search: filters.search,
      order_status: filters.orderStatus || null,
      payment_status: filters.paymentStatus || null,
      provider: filters.provider || null,
    },
  };
}

async function getAdminOrderById(orderId) {
  const order = await adminOrdersRepository.findAdminOrderById(orderId);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const [latestPayment, payments, paymentAttempts, items, requests] =
    await Promise.all([
      adminOrdersRepository.findLatestPaymentForOrder(orderId),
      adminOrdersRepository.findPaymentsForOrder(orderId),
      adminOrdersRepository.findPaymentAttemptsForCheckout(
        order.checkout_session_id,
      ),
      adminOrdersRepository.findItemsForOrder(orderId),
      adminOrdersRepository.findRequestsForOrder(orderId),
    ]);

  return {
    order: normalizeOrderDetails(order),
    payment: normalizePayment(latestPayment),
    latest_payment: normalizePayment(latestPayment),
    payments: payments.map(normalizePayment),
    payment_attempts: paymentAttempts.map(normalizePaymentAttempt),
    items: items.map(normalizeOrderItem),
    requests: requests.map(normalizeRequest),
  };
}

async function updateAdminOrderStatus(orderId, requestedStatus) {
  const orderStatus = String(requestedStatus || "").trim();

  if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
    throw new ApiError(400, "Invalid order status");
  }

  return adminOrdersRepository.withTransaction(async (connection) => {
    const existingOrder = await adminOrdersRepository.findAdminOrderForUpdate(
      connection,
      orderId,
    );

    if (!existingOrder) {
      throw new ApiError(404, "Order not found");
    }

    const { isSameStatus } = validateStatusTransition(
      existingOrder.order_status,
      orderStatus,
    );

    if (isSameStatus) {
      return {
        message: `Order already has status "${orderStatus}".`,
        order_status: orderStatus,
        stock_restored: false,
      };
    }

    const shouldRestoreStock = STATUSES_THAT_RESTORE_STOCK.has(orderStatus);

    if (shouldRestoreStock) {
      await inventoryService.restoreOrderStock(connection, orderId);
    }

    const affectedRows = await adminOrdersRepository.updateOrderStatus(
      connection,
      orderId,
      orderStatus,
    );

    if (affectedRows !== 1) {
      throw new ApiError(404, "Order not found");
    }

    return {
      message: shouldRestoreStock
        ? `Order status updated to "${orderStatus}" and stock restored successfully.`
        : "Order status updated successfully.",
      order_status: orderStatus,
      stock_restored: shouldRestoreStock,
    };
  });
}

module.exports = {
  getAdminOrders,
  getAdminOrderById,
  updateAdminOrderStatus,
};
