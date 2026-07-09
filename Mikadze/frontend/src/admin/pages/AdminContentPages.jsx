import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminContentPages } from "../adminApi";

function statusBadge(isActive, activeText, inactiveText) {
  return (
    <span
      className={`badge ${
        isActive ? "text-bg-success" : "text-bg-light border text-dark"
      }`}
    >
      {isActive ? activeText : inactiveText}
    </span>
  );
}

export default function AdminContentPages() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadPages() {
      setLoading(true);
      setError("");

      try {
        const data = await getAdminContentPages();

        if (!ignore) {
          setPages(data.pages || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load content pages");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadPages();

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="container-fluid px-0">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="h4 mb-1 text-dark">Content Pages</h2>
          <p className="text-secondary mb-0">
            Manage legal, policy, business, and support pages.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body py-4">
            <div className="d-flex align-items-center gap-3">
              <div
                className="spinner-border spinner-border-sm text-dark"
                role="status"
                aria-hidden="true"
              />
              <span className="text-dark">Loading content pages...</span>
            </div>
          </div>
        </div>
      ) : null}

      {!loading && error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {!loading && !error ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body border-bottom d-flex justify-content-between align-items-center">
            <div className="fw-semibold text-dark">All Content Pages</div>
            <span className="badge text-bg-light border">
              {pages.length} page{pages.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Page</th>
                  <th scope="col">Slug</th>
                  <th scope="col">Order</th>
                  <th scope="col">Published</th>
                  <th scope="col">Footer</th>
                  <th scope="col">Menu</th>
                  <th scope="col">Checkout</th>
                  <th scope="col">Owner Review</th>
                  <th scope="col" className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {pages.map((page) => (
                  <tr key={page.id}>
                    <td>
                      <div className="fw-medium text-dark">{page.title_en}</div>
                      <div className="small text-secondary">
                        {page.title_ka}
                      </div>
                    </td>

                    <td className="text-secondary">{page.slug}</td>

                    <td className="text-secondary">{page.sort_order ?? 100}</td>

                    <td>
                      {statusBadge(page.is_published, "Published", "Hidden")}
                    </td>

                    <td>{statusBadge(page.show_in_footer, "Yes", "No")}</td>

                    <td>{statusBadge(page.show_in_menu, "Yes", "No")}</td>

                    <td>{statusBadge(page.show_in_checkout, "Yes", "No")}</td>

                    <td>
                      {statusBadge(
                        page.requires_owner_review,
                        "Needs review",
                        "Approved",
                      )}
                    </td>

                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        <Link
                          to={`/pages/${page.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline-secondary btn-sm"
                        >
                          View
                        </Link>

                        <Link
                          to={`/admin/content-pages/${page.id}/edit`}
                          className="btn btn-outline-dark btn-sm"
                        >
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages.length === 0 ? (
            <div className="card-body py-4">
              <p className="text-secondary mb-0">
                No content pages found. Run the content page seed script first.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
