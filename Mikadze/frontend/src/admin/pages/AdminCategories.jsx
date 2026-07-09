import { useEffect, useMemo, useState } from "react";
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  updateAdminCategory,
  updateAdminCategoryStatus,
} from "../adminApi";

const EMPTY_FORM = {
  name_en: "",
  name_ka: "",
  slug: "",
  sort_order: "0",
  is_active: true,
};

function getCategoryLabel(category) {
  const en = category.name_en || category.name || "";
  const ka = category.name_ka || "";

  if (en && ka && en !== ka) {
    return `${en} / ${ka}`;
  }

  return en || ka || "Category";
}

function isCategoryActive(category) {
  return category.is_active === true || Number(category.is_active) === 1;
}

function sortCategories(categories) {
  return [...categories].sort((a, b) => {
    const orderDifference =
      Number(a.sort_order || 0) - Number(b.sort_order || 0);

    if (orderDifference !== 0) {
      return orderDifference;
    }

    return getCategoryLabel(a).localeCompare(getCategoryLabel(b));
  });
}

export default function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isEditing = Boolean(editingId);
  const sortedCategories = useMemo(
    () => sortCategories(categories),
    [categories],
  );

  useEffect(() => {
    let cancelled = false;

    getAdminCategories()
      .then((data) => {
        if (!cancelled) {
          setCategories(data.categories || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || "Failed to load categories.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function reloadCategories() {
    try {
      setLoading(true);
      setError("");

      const data = await getAdminCategories();
      setCategories(data.categories || []);
    } catch (err) {
      setError(err.message || "Failed to load categories.");
    } finally {
      setLoading(false);
    }
  }

  function resetForm({ clearMessages = true } = {}) {
    setForm(EMPTY_FORM);
    setEditingId(null);

    if (clearMessages) {
      setError("");
      setSuccessMessage("");
    }
  }

  function handleEdit(category) {
    setEditingId(category.id);
    setForm({
      name_en: category.name_en || category.name || "",
      name_ka: category.name_ka || category.name || "",
      slug: category.slug || "",
      sort_order: String(category.sort_order ?? 0),
      is_active: isCategoryActive(category),
    });
    setError("");
    setSuccessMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nameEn = form.name_en.trim();
    const nameKa = form.name_ka.trim();
    const slug = form.slug.trim();
    const sortOrder = Number(form.sort_order);

    if (!nameEn) {
      setError("English category name is required.");
      return;
    }

    if (!nameKa) {
      setError("Georgian category name is required.");
      return;
    }

    if (slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      setError("Slug must use lowercase letters, numbers, and hyphens only.");
      return;
    }

    if (!Number.isInteger(sortOrder)) {
      setError("Sort order must be a whole number.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccessMessage("");

      const payload = {
        name_en: nameEn,
        name_ka: nameKa,
        slug: slug || null,
        sort_order: sortOrder,
        is_active: Boolean(form.is_active),
      };

      if (isEditing) {
        const data = await updateAdminCategory(editingId, payload);

        setCategories((prev) =>
          prev.map((category) =>
            category.id === editingId ? data.category : category,
          ),
        );

        resetForm({ clearMessages: false });
        setSuccessMessage("Category updated successfully.");
      } else {
        const data = await createAdminCategory(payload);

        setCategories((prev) => [...prev, data.category]);
        resetForm({ clearMessages: false });
        setSuccessMessage("Category created successfully.");
      }
    } catch (err) {
      setError(err.message || "Failed to save category.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusToggle(category) {
    const currentlyActive = isCategoryActive(category);
    const nextActive = !currentlyActive;

    if (
      currentlyActive &&
      !window.confirm(
        `Deactivate category "${getCategoryLabel(category)}"?`,
      )
    ) {
      return;
    }

    try {
      setStatusUpdatingId(category.id);
      setError("");
      setSuccessMessage("");

      const data = await updateAdminCategoryStatus(category.id, nextActive);

      setCategories((prev) =>
        prev.map((existing) =>
          existing.id === category.id
            ? { ...existing, is_active: nextActive ? 1 : 0 }
            : existing,
        ),
      );

      if (editingId === category.id) {
        setForm((prev) => ({ ...prev, is_active: nextActive }));
      }

      setSuccessMessage(
        data.message ||
          (nextActive
            ? "Category activated successfully."
            : "Category deactivated successfully."),
      );
    } catch (err) {
      setError(err.message || "Failed to update category status.");
    } finally {
      setStatusUpdatingId(null);
    }
  }

  async function handleDelete(category) {
    const productCount = Number(category.product_count || 0);

    if (productCount > 0) {
      setError(
        "This category has products assigned. Move or edit those products before deleting the category, or deactivate it instead.",
      );
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete category "${getCategoryLabel(category)}"?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(category.id);
      setError("");
      setSuccessMessage("");

      const data = await deleteAdminCategory(category.id);

      setCategories((prev) =>
        prev.filter((existing) => existing.id !== category.id),
      );

      if (editingId === category.id) {
        resetForm({ clearMessages: false });
      }

      setSuccessMessage(data.message || "Category deleted successfully.");
    } catch (err) {
      setError(err.message || "Failed to delete category.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="container-fluid px-0">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h1 className="h4 mb-1 text-dark fw-semibold">Categories</h1>
          <p className="text-secondary mb-0">
            Manage category names, slugs, ordering, and public visibility.
          </p>
        </div>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span>{error}</span>
            {categories.length === 0 && !loading ? (
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={reloadCategories}
              >
                Retry
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {successMessage ? (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      ) : null}

      <div className="row g-4">
        <div className="col-12 col-lg-4">
          <form
            className="card border shadow-sm rounded-4 bg-white"
            onSubmit={handleSubmit}
          >
            <div className="card-header bg-light py-3">
              <h2 className="h6 mb-0 text-dark fw-semibold">
                {isEditing ? "Edit Category" : "Add Category"}
              </h2>
            </div>

            <div className="card-body p-4">
              <div className="mb-3">
                <label
                  htmlFor="category-name-en"
                  className="form-label text-dark fw-medium"
                >
                  Category Name EN
                </label>

                <input
                  id="category-name-en"
                  type="text"
                  className="form-control"
                  value={form.name_en}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      name_en: event.target.value,
                    }))
                  }
                  placeholder="Example: Hoodies"
                  maxLength={160}
                  required
                />
              </div>

              <div className="mb-3">
                <label
                  htmlFor="category-name-ka"
                  className="form-label text-dark fw-medium"
                >
                  Category Name KA
                </label>

                <input
                  id="category-name-ka"
                  type="text"
                  className="form-control"
                  value={form.name_ka}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      name_ka: event.target.value,
                    }))
                  }
                  placeholder="მაგალითად: ჰუდები"
                  maxLength={160}
                  required
                />
              </div>

              <div className="mb-3">
                <label
                  htmlFor="category-slug"
                  className="form-label text-dark fw-medium"
                >
                  Slug
                </label>

                <input
                  id="category-slug"
                  type="text"
                  className="form-control"
                  value={form.slug}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      slug: event.target.value
                        .toLowerCase()
                        .replace(/\s+/g, "-"),
                    }))
                  }
                  placeholder="hoodies"
                  maxLength={160}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                />

                <div className="form-text">
                  Leave blank when creating to generate it from the English
                  name.
                </div>
              </div>

              <div className="mb-3">
                <label
                  htmlFor="category-sort-order"
                  className="form-label text-dark fw-medium"
                >
                  Sort Order
                </label>

                <input
                  id="category-sort-order"
                  type="number"
                  step="1"
                  className="form-control"
                  value={form.sort_order}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      sort_order: event.target.value,
                    }))
                  }
                />

                <div className="form-text">
                  Lower numbers appear first.
                </div>
              </div>

              <div className="form-check mb-0">
                <input
                  id="category-is-active"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.is_active}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      is_active: event.target.checked,
                    }))
                  }
                />
                <label
                  className="form-check-label"
                  htmlFor="category-is-active"
                >
                  Active
                </label>
              </div>

              <div className="d-flex flex-column gap-2 mt-4">
                <button
                  type="submit"
                  className="btn btn-dark"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : isEditing
                      ? "Save Category"
                      : "Create Category"}
                </button>

                {isEditing ? (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => resetForm()}
                    disabled={saving}
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </div>
            </div>
          </form>
        </div>

        <div className="col-12 col-lg-8">
          <div className="card border shadow-sm rounded-4 bg-white overflow-hidden">
            <div className="card-header bg-light py-3 d-flex justify-content-between align-items-center">
              <h2 className="h6 mb-0 text-dark fw-semibold">
                Existing Categories
              </h2>

              <span className="badge text-bg-light border">
                {sortedCategories.length}
              </span>
            </div>

            {loading ? (
              <div className="card-body p-4" role="status">
                Loading categories...
              </div>
            ) : sortedCategories.length === 0 ? (
              <div className="card-body p-4">
                <p className="text-secondary mb-0">No categories yet.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th scope="col">Category</th>
                      <th scope="col">Slug</th>
                      <th scope="col">Products</th>
                      <th scope="col">Order</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="text-end">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {sortedCategories.map((category) => {
                      const productCount = Number(category.product_count || 0);
                      const canDelete = productCount === 0;
                      const active = isCategoryActive(category);
                      const statusUpdating =
                        statusUpdatingId === category.id;

                      return (
                        <tr key={category.id}>
                          <td>
                            <div className="fw-semibold text-dark">
                              {category.name_en || category.name}
                            </div>

                            <div className="small text-secondary">
                              {category.name_ka || category.name}
                            </div>
                          </td>

                          <td className="text-secondary">{category.slug}</td>

                          <td>
                            <span className="badge text-bg-light border">
                              {productCount}
                            </span>
                          </td>

                          <td className="text-secondary">
                            {Number(category.sort_order || 0)}
                          </td>

                          <td>
                            <span
                              className={`badge ${
                                active
                                  ? "text-bg-success"
                                  : "text-bg-secondary"
                              }`}
                            >
                              {active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="text-end">
                            <div className="d-inline-flex flex-wrap justify-content-end gap-2">
                              <button
                                type="button"
                                className="btn btn-outline-dark btn-sm"
                                onClick={() => handleEdit(category)}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className={`btn btn-sm ${
                                  active
                                    ? "btn-outline-secondary"
                                    : "btn-outline-success"
                                }`}
                                onClick={() => handleStatusToggle(category)}
                                disabled={statusUpdating}
                              >
                                {statusUpdating
                                  ? "Updating..."
                                  : active
                                    ? "Deactivate"
                                    : "Activate"}
                              </button>

                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleDelete(category)}
                                disabled={
                                  !canDelete || deletingId === category.id
                                }
                                title={
                                  canDelete
                                    ? "Permanently delete category"
                                    : "Move products out of this category before deleting"
                                }
                              >
                                {deletingId === category.id
                                  ? "Deleting..."
                                  : "Delete"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-secondary small mt-3 mb-0">
            Deactivate a category to hide it from public catalog discovery.
            Permanent deletion is available only when no products are assigned.
          </p>
        </div>
      </div>
    </div>
  );
}
