import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminProducts, updateAdminProductStatus } from "../adminApi";
import { formatMoney } from "../../utils/currency";

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let ignore = false;

    const loadProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminProducts();

        if (!ignore) {
          setProducts(data.products || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load products");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      ignore = true;
    };
  }, []);

  const handleStatusChange = async (product) => {
    const nextActive = !product.is_active;

    if (!nextActive) {
      const confirmed = window.confirm(
        `Deactivate "${product.name}"? It will stop appearing publicly.`,
      );

      if (!confirmed) return;
    }

    try {
      setUpdatingId(product.id);
      await updateAdminProductStatus(product.id, nextActive);

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, is_active: nextActive } : item,
        ),
      );
    } catch (err) {
      setError(err.message || "Failed to update product status");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="container-fluid px-0">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="h4 mb-1 text-dark">Products</h2>
          <p className="text-secondary mb-0">
            Manage catalog data, collection assignment, stock, and visibility.
          </p>
        </div>

        <Link to="/admin/products/new" className="btn btn-dark">
          + New Product
        </Link>
      </div>

      {loading ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body py-4 d-flex align-items-center gap-3">
            <div className="spinner-border spinner-border-sm text-dark" aria-hidden="true" />
            <span className="text-dark">Loading products...</span>
          </div>
        </div>
      ) : null}

      {!loading && error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {!loading && !error && products.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body py-4">
            <h3 className="h5 text-dark mb-2">No products yet</h3>
            <p className="text-secondary mb-3">
              Create your first product with local images and stock variants.
            </p>
            <Link to="/admin/products/new" className="btn btn-dark">
              Create Product
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && !error && products.length > 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body border-bottom d-flex justify-content-between align-items-center">
            <div className="fw-semibold text-dark">All Products</div>
            <span className="badge text-bg-light border">
              {products.length} item{products.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Category</th>
                  <th scope="col">Collection</th>
                  <th scope="col">From Price</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Variants</th>
                  <th scope="col">Images</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-end">Actions</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="fw-medium text-dark">{product.name}</div>
                      <div className="small text-secondary">{product.slug}</div>
                    </td>
                    <td className="text-dark">{product.category_name || "-"}</td>
                    <td className="text-dark">{product.collection_name || "-"}</td>
                    <td className="text-dark">
                      {product.price != null ? formatMoney(product.price) : "-"}
                    </td>
                    <td className="text-dark">{Number(product.total_stock || 0)}</td>
                    <td className="text-dark">{Number(product.variant_count || 0)}</td>
                    <td className="text-dark">{Number(product.image_count || 0)}</td>
                    <td>
                      <span
                        className={`badge ${
                          product.is_active ? "text-bg-success" : "text-bg-secondary"
                        }`}
                      >
                        {product.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        <Link
                          to={`/admin/products/${product.id}/edit`}
                          className="btn btn-outline-dark btn-sm"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className={
                            product.is_active
                              ? "btn btn-outline-secondary btn-sm"
                              : "btn btn-outline-success btn-sm"
                          }
                          onClick={() => handleStatusChange(product)}
                          disabled={updatingId === product.id}
                        >
                          {updatingId === product.id
                            ? "Updating..."
                            : product.is_active
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
