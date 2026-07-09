import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminCategories,
  getAdminCollections,
  getAdminOrders,
  getAdminProducts,
} from "../adminApi";

const EMPTY_METRICS = {
  products: null,
  activeProducts: null,
  categories: null,
  activeCategories: null,
  collections: null,
  activeCollections: null,
  orders: null,
  newOrders: null,
};

const QUICK_LINKS = [
  {
    to: "/admin/products/new",
    title: "Add Product",
    text: "Create a product with images, variants, stock, and collection assignment.",
  },
  {
    to: "/admin/orders",
    title: "Manage Orders",
    text: "Review orders, update valid statuses, and handle buyer requests.",
  },
  {
    to: "/admin/collections",
    title: "Manage Collections",
    text: "Create, edit, feature, or deactivate storefront collections.",
  },
  {
    to: "/admin/delivery-options",
    title: "Delivery Options",
    text: "Manage checkout delivery methods, prices, ordering, and visibility.",
  },
  {
    to: "/admin/store-settings",
    title: "Store Settings",
    text: "Update store identity, contacts, social links, and footer text.",
  },
];

function isActive(item) {
  return item?.is_active === true || Number(item?.is_active) === 1;
}

function getArray(data, key) {
  return Array.isArray(data?.[key]) ? data[key] : [];
}

function getTotalOrders(data) {
  const value = Number(data?.pagination?.total);
  return Number.isFinite(value) ? value : null;
}

function MetricCard({ label, value, detail, linkTo }) {
  return (
    <div className="col-12 col-sm-6 col-xl">
      <div className="card h-100 border shadow-none">
        <div className="card-body d-flex flex-column gap-2">
          <span className="small text-uppercase text-secondary fw-semibold">
            {label}
          </span>
          <strong className="display-6 fw-semibold text-dark lh-1">
            {value === null ? "—" : value}
          </strong>
          <div className="small text-secondary mt-auto">{detail}</div>
          <Link className="small fw-semibold text-dark" to={linkTo}>
            Open
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState(EMPTY_METRICS);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      getAdminProducts(),
      getAdminCategories(),
      getAdminCollections(),
      getAdminOrders({ page: 1, limit: 1 }),
      getAdminOrders({ orderStatus: "new", page: 1, limit: 1 }),
    ]).then((results) => {
      if (cancelled) {
        return;
      }

      const [productsResult, categoriesResult, collectionsResult, ordersResult, newOrdersResult] =
        results;

      const products =
        productsResult.status === "fulfilled"
          ? getArray(productsResult.value, "products")
          : null;
      const categories =
        categoriesResult.status === "fulfilled"
          ? getArray(categoriesResult.value, "categories")
          : null;
      const collections =
        collectionsResult.status === "fulfilled"
          ? getArray(collectionsResult.value, "collections")
          : null;

      setMetrics({
        products: products ? products.length : null,
        activeProducts: products
          ? products.filter((product) => isActive(product)).length
          : null,
        categories: categories ? categories.length : null,
        activeCategories: categories
          ? categories.filter((category) => isActive(category)).length
          : null,
        collections: collections ? collections.length : null,
        activeCollections: collections
          ? collections.filter((collection) => isActive(collection)).length
          : null,
        orders:
          ordersResult.status === "fulfilled"
            ? getTotalOrders(ordersResult.value)
            : null,
        newOrders:
          newOrdersResult.status === "fulfilled"
            ? getTotalOrders(newOrdersResult.value)
            : null,
      });

      const failedCount = results.filter(
        (result) => result.status === "rejected",
      ).length;

      setWarning(
        failedCount > 0
          ? `${failedCount} dashboard metric${failedCount === 1 ? "" : "s"} could not be loaded.`
          : "",
      );
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setLoading(true);
    setWarning("");
    setReloadKey((value) => value + 1);
  };

  return (
    <div>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
        <div>
          <h2 className="h4 mb-1">Dashboard</h2>
          <p className="mb-0 text-secondary">
            A quick overview of the store and the admin areas that need attention.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-dark btn-sm align-self-start align-self-md-auto"
          onClick={retry}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {warning ? (
        <div className="alert alert-warning d-flex justify-content-between align-items-center gap-3" role="alert">
          <span>{warning}</span>
          <button type="button" className="btn btn-sm btn-dark" onClick={retry}>
            Retry
          </button>
        </div>
      ) : null}

      <div className="row g-3 mb-5">
        <MetricCard
          label="Products"
          value={metrics.products}
          detail={
            metrics.activeProducts === null
              ? "Active count unavailable"
              : `${metrics.activeProducts} active`
          }
          linkTo="/admin/products"
        />

        <MetricCard
          label="Categories"
          value={metrics.categories}
          detail={
            metrics.activeCategories === null
              ? "Active count unavailable"
              : `${metrics.activeCategories} active`
          }
          linkTo="/admin/categories"
        />

        <MetricCard
          label="Collections"
          value={metrics.collections}
          detail={
            metrics.activeCollections === null
              ? "Active count unavailable"
              : `${metrics.activeCollections} active`
          }
          linkTo="/admin/collections"
        />

        <MetricCard
          label="Orders"
          value={metrics.orders}
          detail="All orders"
          linkTo="/admin/orders"
        />

        <MetricCard
          label="New Orders"
          value={metrics.newOrders}
          detail={
            metrics.newOrders > 0 ? "Needs attention" : "No new orders"
          }
          linkTo="/admin/orders"
        />
      </div>

      <section aria-labelledby="dashboard-quick-links-title">
        <div className="d-flex justify-content-between align-items-end gap-3 mb-3">
          <div>
            <h3 className="h5 mb-1" id="dashboard-quick-links-title">
              Quick Links
            </h3>
            <p className="mb-0 small text-secondary">
              Jump directly to the most useful admin tasks.
            </p>
          </div>
        </div>

        <div className="row g-3">
          {QUICK_LINKS.map((link) => (
            <div className="col-12 col-md-6 col-xl-4" key={link.to}>
              <Link
                to={link.to}
                className="card h-100 border shadow-none text-decoration-none text-dark"
              >
                <div className="card-body d-flex flex-column gap-2">
                  <strong>{link.title}</strong>
                  <span className="small text-secondary">{link.text}</span>
                  <span className="small fw-semibold mt-auto">Open →</span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
