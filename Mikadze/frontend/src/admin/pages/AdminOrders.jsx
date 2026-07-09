import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminOrders } from "../adminApi";
import { formatMoney } from "../../utils/currency";

const ORDER_STATUSES = [
  "new",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
];

const PAYMENT_PROVIDERS = ["demo"];
const PAGE_SIZE = 20;

const EMPTY_FILTERS = {
  search: "",
  orderStatus: "",
  paymentStatus: "",
  provider: "",
};

const EMPTY_PAGINATION = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  total_pages: 1,
  has_next_page: false,
  has_previous_page: false,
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

export default function AdminOrders() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);

  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminOrders({
          ...appliedFilters,
          page,
          limit: PAGE_SIZE,
        });

        if (!ignore) {
          setOrders(data.orders || []);
          setPagination(data.pagination || EMPTY_PAGINATION);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load orders");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadOrders();

    return () => {
      ignore = true;
    };
  }, [appliedFilters, page]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;

    setFilters((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedFilters({ ...filters });
  };

  const handleResetFilters = () => {
    setFilters({ ...EMPTY_FILTERS });
    setAppliedFilters({ ...EMPTY_FILTERS });
    setPage(1);
  };

  const totalOrdersLabel = useMemo(() => {
    const total = Number(pagination.total || 0);
    return `${total} order${total !== 1 ? "s" : ""}`;
  }, [pagination.total]);

  const currentPage = Number(pagination.page || page || 1);
  const totalPages = Number(pagination.total_pages || 1);

  return (
    <div className="container-fluid px-0">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="h4 mb-1 text-dark fw-semibold">Orders</h2>
          <p className="text-secondary mb-0">
            Track customer orders, payment progress, and buyer requests.
          </p>
        </div>
      </div>

      <div className="card border shadow-sm rounded-4 overflow-hidden bg-white mb-4">
        <div className="card-header bg-light py-3">
          <h3 className="h6 mb-0 text-dark fw-semibold">Search and Filters</h3>
        </div>

        <div className="card-body p-4">
          <form onSubmit={handleSearchSubmit} className="row g-3">
            <div className="col-12 col-lg-4">
              <label
                className="form-label text-dark fw-medium"
                htmlFor="search"
              >
                Search
              </label>
              <input
                id="search"
                name="search"
                type="text"
                className="form-control"
                placeholder="Order number, customer, phone, email"
                value={filters.search}
                onChange={handleFilterChange}
              />
            </div>

            <div className="col-12 col-md-4 col-lg-3">
              <label
                className="form-label text-dark fw-medium"
                htmlFor="orderStatus"
              >
                Order Status
              </label>
              <select
                id="orderStatus"
                name="orderStatus"
                className="form-select"
                value={filters.orderStatus}
                onChange={handleFilterChange}
              >
                <option value="">All</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-4 col-lg-3">
              <label
                className="form-label text-dark fw-medium"
                htmlFor="paymentStatus"
              >
                Payment Status
              </label>
              <select
                id="paymentStatus"
                name="paymentStatus"
                className="form-select"
                value={filters.paymentStatus}
                onChange={handleFilterChange}
              >
                <option value="">All</option>
                {PAYMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-4 col-lg-2">
              <label
                className="form-label text-dark fw-medium"
                htmlFor="provider"
              >
                Provider
              </label>
              <select
                id="provider"
                name="provider"
                className="form-select"
                value={filters.provider}
                onChange={handleFilterChange}
              >
                <option value="">All</option>
                {PAYMENT_PROVIDERS.map((provider) => (
                  <option key={provider} value={provider}>
                    {provider.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 d-flex flex-column flex-sm-row gap-2 justify-content-end">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={handleResetFilters}
              >
                Reset
              </button>
              <button type="submit" className="btn btn-dark">
                Apply Filters
              </button>
            </div>
          </form>
        </div>
      </div>

      {loading ? (
        <div className="card border shadow-sm rounded-4 bg-white">
          <div className="card-body py-4 px-4">
            <div className="d-flex align-items-center gap-3">
              <div
                className="spinner-border spinner-border-sm text-dark"
                role="status"
                aria-hidden="true"
              />
              <span className="text-secondary">Loading orders...</span>
            </div>
          </div>
        </div>
      ) : null}

      {!loading && error ? (
        <div
          className="alert alert-danger shadow-sm border-0 rounded-3"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      {!loading && !error && orders.length === 0 ? (
        <div className="card border shadow-sm rounded-4 bg-white">
          <div className="card-body py-4 px-4">
            <h3 className="h5 text-dark mb-2">No orders found</h3>
            <p className="text-secondary mb-0">
              Try changing the filters or wait for new customer orders.
            </p>
          </div>
        </div>
      ) : null}

      {!loading && !error && orders.length > 0 ? (
        <div className="card border shadow-sm rounded-4 overflow-hidden bg-white">
          <div className="card-header bg-light py-3 d-flex justify-content-between align-items-center">
            <h3 className="h6 mb-0 text-dark fw-semibold">All Orders</h3>
            <span className="badge text-bg-light border">
              {totalOrdersLabel}
            </span>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th>Provider</th>
                  <th>Requests</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => {
                  const pendingRequests = Number(
                    order.pending_requests_count || 0,
                  );
                  const totalRequests = Number(order.requests_count || 0);

                  return (
                    <tr key={order.id}>
                      <td>
                        <div className="fw-semibold text-dark">
                          {order.order_number || `#${order.id}`}
                        </div>
                        <div className="small text-secondary">ID {order.id}</div>
                      </td>
                      <td className="text-secondary">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="text-dark">{order.customer_name || "-"}</td>
                      <td className="text-dark">
                        {order.customer_phone || "-"}
                      </td>
                      <td className="text-dark">{order.items_count}</td>
                      <td className="text-dark">
                        {formatMoney(order.total_amount)}
                      </td>
                      <td>
                        <span
                          className={`badge ${getPaymentBadgeClass(order.payment_status)}`}
                        >
                          {formatLabel(order.payment_status)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${getOrderBadgeClass(order.order_status)}`}
                        >
                          {formatLabel(order.order_status)}
                        </span>
                      </td>
                      <td className="text-uppercase text-dark">
                        {order.payment_provider || "-"}
                      </td>
                      <td>
                        {pendingRequests > 0 ? (
                          <span className="badge text-bg-warning">
                            {pendingRequests} pending
                          </span>
                        ) : totalRequests > 0 ? (
                          <span className="badge text-bg-light border">
                            {totalRequests} reviewed
                          </span>
                        ) : (
                          <span className="text-secondary">-</span>
                        )}
                      </td>
                      <td className="text-end">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="btn btn-outline-dark btn-sm"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="card-footer bg-white d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 py-3">
            <div className="small text-secondary">
              Page {currentPage} of {totalPages}
            </div>

            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                disabled={!pagination.has_previous_page || loading}
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                disabled={!pagination.has_next_page || loading}
                onClick={() => setPage((previous) => previous + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
