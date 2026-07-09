import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getAdminOrderById,
  reviewAdminOrderRequest,
  updateAdminOrderStatus,
} from "../adminApi";
import { formatMoney } from "../../utils/currency";

const SAFE_ORDER_TRANSITIONS = {
  new: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString();
}

function formatLabel(value) {
  return String(value || "-")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getPaymentBadgeClass(status) {
  switch (status) {
    case "paid":
      return "text-bg-success";
    case "pending":
      return "text-bg-warning";
    case "failed":
    case "cancelled":
      return "text-bg-danger";
    case "refunded":
      return "text-bg-info";
    default:
      return "text-bg-secondary";
  }
}

function getOrderBadgeClass(status) {
  switch (status) {
    case "new":
      return "text-bg-primary";
    case "confirmed":
      return "text-bg-secondary";
    case "processing":
      return "text-bg-info";
    case "shipped":
      return "text-bg-dark";
    case "delivered":
      return "text-bg-success";
    case "cancelled":
      return "text-bg-danger";
    case "returned":
      return "text-bg-warning";
    default:
      return "text-bg-secondary";
  }
}

function getRequestBadgeClass(status) {
  switch (status) {
    case "pending":
      return "text-bg-warning";
    case "approved":
      return "text-bg-success";
    case "rejected":
      return "text-bg-danger";
    default:
      return "text-bg-secondary";
  }
}

export default function AdminOrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState([]);
  const [statusValue, setStatusValue] = useState("");

  const [requestResponses, setRequestResponses] = useState({});
  const [reviewingRequestId, setReviewingRequestId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadOrder = async () => {
      setLoading(true);
      setError("");
      setSuccessMessage("");

      try {
        const data = await getAdminOrderById(id);

        if (ignore) return;

        const loadedOrder = data.order || null;

        setOrder(loadedOrder);
        setPayment(data.payment || data.latest_payment || null);
        setItems(data.items || []);
        setRequests(data.requests || []);
        setStatusValue(loadedOrder?.order_status || "");
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load order details");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadOrder();

    return () => {
      ignore = true;
    };
  }, [id]);

  const itemsCount = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [items],
  );

  const allowedNextStatuses = order?.order_status
    ? SAFE_ORDER_TRANSITIONS[order.order_status] || []
    : [];

  const handleStatusSave = async () => {
    if (!order || statusValue === order.order_status) return;

    if (!allowedNextStatuses.includes(statusValue)) {
      setError(
        `Invalid status transition from ${formatLabel(order.order_status)} to ${formatLabel(statusValue)}.`,
      );
      return;
    }

    setError("");
    setSuccessMessage("");

    try {
      setSavingStatus(true);

      const data = await updateAdminOrderStatus(id, {
        order_status: statusValue,
      });

      const nextStatus = data.order_status || statusValue;

      setOrder((previous) =>
        previous
          ? {
              ...previous,
              order_status: nextStatus,
            }
          : previous,
      );
      setStatusValue(nextStatus);
      setSuccessMessage(data.message || "Order status updated successfully.");
    } catch (err) {
      setError(err.message || "Failed to update order status");
    } finally {
      setSavingStatus(false);
    }
  };

  const handleRequestResponseChange = (requestId, value) => {
    setRequestResponses((previous) => ({
      ...previous,
      [requestId]: value,
    }));
  };

  const handleRequestReview = async (request, reviewStatus) => {
    if (request.status !== "pending") return;

    const adminResponse = String(
      requestResponses[request.id] || "",
    ).trim();

    if (reviewStatus === "rejected" && !adminResponse) {
      setError("Admin response is required when rejecting a request.");
      return;
    }

    setError("");
    setSuccessMessage("");
    setReviewingRequestId(request.id);

    try {
      const data = await reviewAdminOrderRequest(request.id, {
        status: reviewStatus,
        admin_response: adminResponse,
      });

      if (data.request) {
        setRequests((previous) =>
          previous.map((item) =>
            item.id === request.id ? data.request : item,
          ),
        );
      }

      const reviewedOrderStatus = data.order?.order_status;

      if (reviewedOrderStatus) {
        setOrder((previous) =>
          previous
            ? {
                ...previous,
                order_status: reviewedOrderStatus,
              }
            : previous,
        );
        setStatusValue(reviewedOrderStatus);
      }

      setRequestResponses((previous) => ({
        ...previous,
        [request.id]: "",
      }));

      setSuccessMessage(
        data.message ||
          `Request ${reviewStatus === "approved" ? "approved" : "rejected"} successfully.`,
      );
    } catch (err) {
      setError(err.message || "Failed to review order request");
    } finally {
      setReviewingRequestId(null);
    }
  };

  if (loading) {
    return (
      <div className="card border shadow-sm rounded-4 bg-white">
        <div className="card-body py-4 px-4">
          <div className="d-flex align-items-center gap-3">
            <div
              className="spinner-border spinner-border-sm text-dark"
              role="status"
              aria-hidden="true"
            />
            <span className="text-secondary">Loading order details...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="container-fluid px-0">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="h4 mb-0 text-dark fw-semibold">Order Details</h2>
          <Link to="/admin/orders" className="btn btn-outline-dark">
            Back to Orders
          </Link>
        </div>

        <div
          className="alert alert-danger shadow-sm border-0 rounded-3"
          role="alert"
        >
          {error}
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container-fluid px-0">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="h4 mb-0 text-dark fw-semibold">Order Details</h2>
          <Link to="/admin/orders" className="btn btn-outline-dark">
            Back to Orders
          </Link>
        </div>

        <div className="card border shadow-sm rounded-4 bg-white">
          <div className="card-body p-4">
            <p className="mb-0 text-dark">Order not found.</p>
          </div>
        </div>
      </div>
    );
  }

  const currentStatus = order.order_status || "";
  const hasNextStatus = allowedNextStatuses.length > 0;

  return (
    <div className="container-fluid px-0">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="h4 mb-1 text-dark fw-semibold">
            {order.order_number || `Order #${order.id}`}
          </h2>
          <p className="text-secondary mb-0">
            ID {order.id} · Created on {formatDate(order.created_at)}
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <span
            className={`badge ${getPaymentBadgeClass(order.payment_status)}`}
          >
            Payment: {formatLabel(order.payment_status)}
          </span>

          <span className={`badge ${getOrderBadgeClass(order.order_status)}`}>
            Order: {formatLabel(order.order_status)}
          </span>

          {payment?.provider ? (
            <span className="badge text-bg-light border text-uppercase">
              {payment.provider}
            </span>
          ) : null}

          <Link
            to="/admin/orders"
            className="btn btn-outline-dark btn-sm ms-md-2"
          >
            Back to Orders
          </Link>
        </div>
      </div>

      {error ? (
        <div
          className="alert alert-danger shadow-sm border-0 rounded-3"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {successMessage ? (
        <div
          className="alert alert-success shadow-sm border-0 rounded-3"
          role="alert"
        >
          {successMessage}
        </div>
      ) : null}

      <div className="row g-4">
        <div className="col-12 col-xl-8">
          <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
            <div className="card-header bg-light py-3 d-flex justify-content-between align-items-center">
              <h3 className="h6 mb-0 text-dark fw-semibold">Items</h3>
              <span className="badge text-bg-light border">
                {itemsCount} item{itemsCount !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Product</th>
                    <th>Variant</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th>Line Total</th>
                  </tr>
                </thead>

                <tbody>
                  {items.length > 0 ? (
                    items.map((item) => (
                      <tr key={item.id}>
                        <td className="text-dark fw-medium">
                          {item.product_name}
                        </td>
                        <td className="text-secondary">
                          {item.color || "-"} / {item.size || "-"}
                        </td>
                        <td className="text-dark">{item.quantity}</td>
                        <td className="text-dark">
                          {formatMoney(item.unit_price)}
                        </td>
                        <td className="text-dark fw-medium">
                          {formatMoney(item.line_total)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="5"
                        className="text-center text-secondary py-4"
                      >
                        No order items found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
            <div className="card-header bg-light py-3 d-flex justify-content-between align-items-center">
              <h3 className="h6 mb-0 text-dark fw-semibold">
                Cancellation / Return Requests
              </h3>
              <span className="badge text-bg-light border">
                {requests.length}
              </span>
            </div>

            <div className="card-body p-4">
              {requests.length === 0 ? (
                <p className="text-secondary mb-0">No buyer requests.</p>
              ) : (
                <div className="d-grid gap-4">
                  {requests.map((request) => {
                    const isPending = request.status === "pending";
                    const isReviewing = reviewingRequestId === request.id;
                    const responseValue =
                      requestResponses[request.id] || "";

                    return (
                      <div
                        className="border rounded-3 p-3"
                        key={request.id}
                      >
                        <div className="d-flex flex-column flex-sm-row justify-content-between gap-2 mb-3">
                          <div>
                            <div className="fw-semibold text-dark">
                              {formatLabel(request.request_type)} Request
                            </div>
                            <div className="small text-secondary">
                              Requested {formatDate(request.requested_at)}
                            </div>
                          </div>

                          <div>
                            <span
                              className={`badge ${getRequestBadgeClass(request.status)}`}
                            >
                              {formatLabel(request.status)}
                            </span>
                          </div>
                        </div>

                        <div className="mb-3">
                          <div className="small text-secondary mb-1">
                            Customer Reason
                          </div>
                          <div
                            className="text-dark"
                            style={{ whiteSpace: "pre-wrap" }}
                          >
                            {request.customer_reason || "-"}
                          </div>
                        </div>

                        {isPending ? (
                          <>
                            <div className="mb-3">
                              <label
                                className="form-label text-dark fw-medium"
                                htmlFor={`request-response-${request.id}`}
                              >
                                Admin Response
                              </label>
                              <textarea
                                id={`request-response-${request.id}`}
                                className="form-control"
                                rows="3"
                                maxLength="1000"
                                value={responseValue}
                                onChange={(event) =>
                                  handleRequestResponseChange(
                                    request.id,
                                    event.target.value,
                                  )
                                }
                                placeholder="Required for rejection; optional for approval"
                                disabled={isReviewing}
                              />
                            </div>

                            <div className="d-flex flex-column flex-sm-row gap-2">
                              <button
                                type="button"
                                className="btn btn-success"
                                disabled={isReviewing}
                                onClick={() =>
                                  handleRequestReview(request, "approved")
                                }
                              >
                                {isReviewing ? "Reviewing..." : "Approve"}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                disabled={isReviewing}
                                onClick={() =>
                                  handleRequestReview(request, "rejected")
                                }
                              >
                                {isReviewing ? "Reviewing..." : "Reject"}
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="border-top pt-3">
                            <div className="small text-secondary mb-1">
                              Admin Response
                            </div>
                            <div
                              className="text-dark"
                              style={{ whiteSpace: "pre-wrap" }}
                            >
                              {request.admin_response || "No response provided."}
                            </div>
                            <div className="small text-secondary mt-2">
                              Reviewed {formatDate(request.reviewed_at)}
                              {request.reviewed_by_admin_name
                                ? ` by ${request.reviewed_by_admin_name}`
                                : ""}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="card border shadow-sm rounded-4 overflow-hidden bg-white">
            <div className="card-header bg-light py-3">
              <h3 className="h6 mb-0 text-dark fw-semibold">Customer Notes</h3>
            </div>

            <div className="card-body p-4">
              {order.notes ? (
                <p
                  className="mb-0 text-dark"
                  style={{ whiteSpace: "pre-wrap" }}
                >
                  {order.notes}
                </p>
              ) : (
                <p className="mb-0 text-secondary">
                  No notes provided by customer.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-4">
          <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
            <div className="card-header bg-light py-3">
              <h3 className="h6 mb-0 text-dark fw-semibold">Order Status</h3>
            </div>

            <div className="card-body p-4">
              <div className="mb-3">
                <div className="small text-secondary">Current Status</div>
                <div className="fw-semibold text-dark">
                  {formatLabel(currentStatus)}
                </div>
              </div>

              {hasNextStatus ? (
                <>
                  <label
                    htmlFor="order-status"
                    className="form-label text-dark fw-medium"
                  >
                    Next Status
                  </label>

                  <select
                    id="order-status"
                    className="form-select mb-3"
                    value={statusValue}
                    onChange={(event) => setStatusValue(event.target.value)}
                  >
                    <option value={currentStatus}>
                      Keep {formatLabel(currentStatus)}
                    </option>
                    {allowedNextStatuses.map((status) => (
                      <option key={status} value={status}>
                        {formatLabel(status)}
                      </option>
                    ))}
                  </select>

                  <p className="small text-secondary mb-3">
                    Only backend-approved next statuses are available.
                    Cancelling or returning restores stock.
                  </p>

                  <button
                    type="button"
                    className="btn btn-dark w-100"
                    onClick={handleStatusSave}
                    disabled={
                      savingStatus || statusValue === order.order_status
                    }
                  >
                    {savingStatus ? "Saving..." : "Save Status"}
                  </button>
                </>
              ) : (
                <p className="small text-secondary mb-0">
                  This is a final status. No further manual transition is
                  allowed.
                </p>
              )}
            </div>
          </div>

          <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
            <div className="card-header bg-light py-3">
              <h3 className="h6 mb-0 text-dark fw-semibold">Customer</h3>
            </div>

            <div className="card-body p-4 d-grid gap-3">
              <div>
                <div className="small text-secondary">Name</div>
                <div className="text-dark fw-medium">
                  {order.customer_name || "-"}
                </div>
              </div>

              <div>
                <div className="small text-secondary">Phone</div>
                <div className="text-dark fw-medium">
                  {order.customer_phone || "-"}
                </div>
              </div>

              <div>
                <div className="small text-secondary">Email</div>
                <div className="text-dark fw-medium">
                  {order.customer_email || "No email provided"}
                </div>
              </div>

              <div>
                <div className="small text-secondary">Customer Language</div>
                <div className="text-dark fw-medium text-uppercase">
                  {order.customer_language || "en"}
                </div>
              </div>
            </div>
          </div>

          <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
            <div className="card-header bg-light py-3">
              <h3 className="h6 mb-0 text-dark fw-semibold">Shipping</h3>
            </div>

            <div className="card-body p-4 d-grid gap-3">
              <div>
                <div className="small text-secondary">City</div>
                <div className="text-dark fw-medium">
                  {order.shipping_city || "-"}
                </div>
              </div>

              <div>
                <div className="small text-secondary">Address</div>
                <div className="text-dark fw-medium">
                  {order.shipping_address || "-"}
                </div>
              </div>

              <div>
                <div className="small text-secondary">Delivery</div>
                <div className="text-dark fw-medium">
                  {order.delivery?.name_en ||
                    order.shipping_method ||
                    "owner_confirmed_later"}
                </div>
              </div>
            </div>
          </div>

          <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
            <div className="card-header bg-light py-3">
              <h3 className="h6 mb-0 text-dark fw-semibold">Payment</h3>
            </div>

            <div className="card-body p-4 d-grid gap-3">
              <div>
                <div className="small text-secondary">Order Payment Status</div>
                <div>
                  <span
                    className={`badge ${getPaymentBadgeClass(order.payment_status)}`}
                  >
                    {formatLabel(order.payment_status)}
                  </span>
                </div>
              </div>

              <div>
                <div className="small text-secondary">Provider</div>
                <div className="text-dark fw-medium text-uppercase">
                  {payment?.provider || "-"}
                </div>
              </div>

              <div>
                <div className="small text-secondary">Payment ID</div>
                <div className="text-dark fw-medium">
                  {payment?.payment_id || "No payment record"}
                </div>
              </div>

              <div>
                <div className="small text-secondary">Gateway Status</div>
                <div>
                  <span
                    className={`badge ${getPaymentBadgeClass(payment?.status)}`}
                  >
                    {formatLabel(payment?.status)}
                  </span>
                </div>
              </div>

              <div>
                <div className="small text-secondary">Payment Amount</div>
                <div className="text-dark fw-medium">
                  {payment ? formatMoney(payment.amount) : "-"}
                </div>
              </div>
            </div>
          </div>

          <div className="card border shadow-sm rounded-4 overflow-hidden bg-white">
            <div className="card-header bg-light py-3">
              <h3 className="h6 mb-0 text-dark fw-semibold">Totals</h3>
            </div>

            <div className="card-body p-4 d-grid gap-2">
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-secondary">Subtotal</span>
                <strong className="text-dark">
                  {formatMoney(order.subtotal_amount || 0)}
                </strong>
              </div>

              <div className="d-flex justify-content-between align-items-center">
                <span className="text-secondary">Shipping</span>
                <strong className="text-dark">
                  {formatMoney(order.shipping_amount || 0)}
                </strong>
              </div>

              <hr className="my-2" />

              <div className="d-flex justify-content-between align-items-center">
                <span className="text-secondary">Order Total</span>
                <strong className="text-dark">
                  {formatMoney(order.total_amount)}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
