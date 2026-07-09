const ApiError = require("../../shared/ApiError");
const orderRequestsRepository = require("./orderRequests.repository");
const inventoryService = require("../inventory/inventory.service");

const CANCELLATION_ALLOWED_STATUSES = ["new", "confirmed", "processing"];
const RETURN_ALLOWED_STATUSES = ["delivered"];

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizePublicToken(value) {
  const token = normalizeText(value).toLowerCase();

  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new ApiError(400, "Order token format is invalid.");
  }

  return token;
}

function normalizeRequestType(value) {
  const requestType = normalizeText(value).toLowerCase();

  if (!["cancellation", "return"].includes(requestType)) {
    throw new ApiError(400, "Request type must be cancellation or return.");
  }

  return requestType;
}

function normalizeReviewStatus(value) {
  const status = normalizeText(value).toLowerCase();

  if (!["approved", "rejected"].includes(status)) {
    throw new ApiError(400, "Review status must be approved or rejected.");
  }

  return status;
}

function normalizeReason(value) {
  const reason = normalizeText(value);

  if (reason.length < 5) {
    throw new ApiError(400, "Request reason must be at least 5 characters.");
  }

  if (reason.length > 1000) {
    throw new ApiError(400, "Request reason must be 1000 characters or less.");
  }

  return reason;
}

function normalizeAdminResponse(value, reviewStatus) {
  const response = normalizeText(value);

  if (reviewStatus === "rejected" && response.length < 2) {
    throw new ApiError(
      400,
      "Admin response is required when rejecting a request.",
    );
  }

  if (response.length > 1000) {
    throw new ApiError(400, "Admin response must be 1000 characters or less.");
  }

  return response || null;
}

function normalizeRequest(request) {
  if (!request) {
    return null;
  }

  return {
    ...request,
    id: Number(request.id),
    order_id: Number(request.order_id),
    reviewed_by_admin_id: request.reviewed_by_admin_id
      ? Number(request.reviewed_by_admin_id)
      : null,
  };
}

function normalizeAdminRequest(request) {
  return {
    id: Number(request.id),
    order_id: Number(request.order_id),
    request_type: request.request_type,
    status: request.status,
    customer_reason: request.customer_reason,
    admin_response: request.admin_response,
    reviewed_by_admin_id: request.reviewed_by_admin_id
      ? Number(request.reviewed_by_admin_id)
      : null,
    requested_at: request.requested_at,
    reviewed_at: request.reviewed_at,
    created_at: request.created_at,
    updated_at: request.updated_at,
  };
}

function normalizeAdminOrderFromRequest(request, orderStatusOverride = null) {
  return {
    id: Number(request.order_id),
    order_number: request.order_number,
    public_token: request.public_token,
    payment_status: request.payment_status,
    order_status: orderStatusOverride || request.order_status,
  };
}

function buildRequestAvailability(order, pendingRequest = null) {
  const hasPendingRequest = Boolean(pendingRequest);
  const baseBlockedReason = hasPendingRequest
    ? "There is already a pending request for this order."
    : null;

  let cancellationReason = null;

  if (baseBlockedReason) {
    cancellationReason = baseBlockedReason;
  } else if (order.payment_status !== "paid") {
    cancellationReason =
      "Cancellation request is available only for paid orders.";
  } else if (!CANCELLATION_ALLOWED_STATUSES.includes(order.order_status)) {
    cancellationReason =
      "Cancellation request is available only before the order is shipped or completed.";
  }

  let returnReason = null;

  if (baseBlockedReason) {
    returnReason = baseBlockedReason;
  } else if (order.payment_status !== "paid") {
    returnReason = "Return request is available only for paid orders.";
  } else if (!RETURN_ALLOWED_STATUSES.includes(order.order_status)) {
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

function validateRequestedAction(order, requestType, pendingRequest) {
  const availability = buildRequestAvailability(order, pendingRequest);
  const selectedAvailability =
    requestType === "cancellation"
      ? availability.cancellation
      : availability.return;

  if (!selectedAvailability.can_request) {
    throw new ApiError(400, selectedAvailability.reason);
  }

  return availability;
}

function validateRequestCanBeApproved(request) {
  if (request.payment_status !== "paid") {
    throw new ApiError(
      400,
      "Only paid orders can have approved buyer requests.",
    );
  }

  if (
    request.request_type === "cancellation" &&
    !CANCELLATION_ALLOWED_STATUSES.includes(request.order_status)
  ) {
    throw new ApiError(
      400,
      "Cancellation request can be approved only before the order is shipped or completed.",
    );
  }

  if (
    request.request_type === "return" &&
    !RETURN_ALLOWED_STATUSES.includes(request.order_status)
  ) {
    throw new ApiError(
      400,
      "Return request can be approved only after the order is delivered.",
    );
  }
}

function getApprovedOrderStatus(requestType) {
  if (requestType === "cancellation") {
    return "cancelled";
  }

  if (requestType === "return") {
    return "returned";
  }

  throw new ApiError(400, "Unsupported request type.");
}

function getPublicModuleStatus() {
  return {
    module: "orderRequests",
    public_ready: true,
    buyer_request_creation_ready: true,
    message:
      "Order requests module is mounted and buyer request creation is active.",
  };
}

function getAdminModuleStatus() {
  return {
    module: "orderRequests",
    admin_ready: true,
    admin_review_ready: true,
    message:
      "Admin order requests module is mounted and admin approve/reject is active.",
  };
}

async function createPublicOrderRequest(body = {}) {
  const publicToken = normalizePublicToken(body.order_token);
  const requestType = normalizeRequestType(body.request_type);
  const customerReason = normalizeReason(body.customer_reason);

  return orderRequestsRepository.withTransaction(async (connection) => {
    const order = await orderRequestsRepository.findOrderByPublicTokenForUpdate(
      connection,
      publicToken,
    );

    if (!order) {
      throw new ApiError(404, "Order not found.");
    }

    const pendingRequest =
      await orderRequestsRepository.findPendingRequestForOrder(
        connection,
        order.id,
      );

    validateRequestedAction(order, requestType, pendingRequest);

    const requestId = await orderRequestsRepository.insertOrderRequest(
      connection,
      {
        order_id: order.id,
        request_type: requestType,
        customer_reason: customerReason,
      },
    );

    const createdRequest = await orderRequestsRepository.findOrderRequestById(
      connection,
      requestId,
    );

    return {
      message:
        requestType === "cancellation"
          ? "Cancellation request submitted successfully."
          : "Return request submitted successfully.",
      order: {
        id: Number(order.id),
        order_number: order.order_number,
        payment_status: order.payment_status,
        order_status: order.order_status,
      },
      request: normalizeRequest(createdRequest),
      request_availability: buildRequestAvailability(order, createdRequest),
    };
  });
}

async function reviewAdminOrderRequest(requestId, body = {}, adminId = null) {
  const normalizedRequestId = Number(requestId);

  if (!Number.isInteger(normalizedRequestId) || normalizedRequestId <= 0) {
    throw new ApiError(400, "Request ID must be a positive number.");
  }

  const reviewStatus = normalizeReviewStatus(body.status || body.review_status);
  const adminResponse = normalizeAdminResponse(
    body.admin_response,
    reviewStatus,
  );

  return orderRequestsRepository.withTransaction(async (connection) => {
    const request = await orderRequestsRepository.findAdminRequestForUpdate(
      connection,
      normalizedRequestId,
    );

    if (!request) {
      throw new ApiError(404, "Order request not found.");
    }

    if (request.status !== "pending") {
      throw new ApiError(400, "Only pending requests can be reviewed.");
    }

    let stockRestored = false;
    let finalOrderStatus = request.order_status;

    if (reviewStatus === "approved") {
      validateRequestCanBeApproved(request);

      finalOrderStatus = getApprovedOrderStatus(request.request_type);

      await inventoryService.restoreOrderStock(connection, request.order_id);

      const affectedRows = await orderRequestsRepository.updateOrderStatus(
        connection,
        request.order_id,
        finalOrderStatus,
      );

      if (affectedRows !== 1) {
        throw new ApiError(404, "Order not found.");
      }

      stockRestored = true;
    }

    const affectedReviewRows =
      await orderRequestsRepository.updateOrderRequestReview(connection, {
        request_id: request.id,
        status: reviewStatus,
        admin_response: adminResponse,
        reviewed_by_admin_id: adminId,
      });

    if (affectedReviewRows !== 1) {
      throw new ApiError(409, "Order request was already reviewed.");
    }

    const reviewedRequest = await orderRequestsRepository.findOrderRequestById(
      connection,
      request.id,
    );

    return {
      message:
        reviewStatus === "approved"
          ? "Order request approved successfully."
          : "Order request rejected successfully.",
      order: normalizeAdminOrderFromRequest(request, finalOrderStatus),
      request: normalizeRequest(reviewedRequest),
      stock_restored: stockRestored,
    };
  });
}

module.exports = {
  getPublicModuleStatus,
  getAdminModuleStatus,
  createPublicOrderRequest,
  reviewAdminOrderRequest,
};
