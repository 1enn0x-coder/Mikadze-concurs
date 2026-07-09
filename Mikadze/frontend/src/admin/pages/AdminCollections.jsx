import { useEffect, useMemo, useState } from "react";
import {
  createAdminCollection,
  deleteAdminCollection,
  getAdminCollections,
  updateAdminCollection,
} from "../adminApi";

const EMPTY_FORM = {
  slug: "",
  name_en: "",
  name_ka: "",
  short_description_en: "",
  short_description_ka: "",
  story_en: "",
  story_ka: "",
  cover_image_url: "",
  is_active: true,
  is_featured_home: false,
  is_featured_nav: false,
  sort_order: 0,
};

function toFormState(collection) {
  return {
    slug: collection.slug || "",
    name_en: collection.name_en || "",
    name_ka: collection.name_ka || "",
    short_description_en: collection.short_description_en || "",
    short_description_ka: collection.short_description_ka || "",
    story_en: collection.story_en || "",
    story_ka: collection.story_ka || "",
    cover_image_url: collection.cover_image_url || "",
    is_active: Boolean(collection.is_active),
    is_featured_home: Boolean(collection.is_featured_home),
    is_featured_nav: Boolean(collection.is_featured_nav),
    sort_order: Number(collection.sort_order || 0),
  };
}

function buildPayload(form) {
  return {
    ...form,
    slug: form.slug.trim().toLowerCase(),
    name_en: form.name_en.trim(),
    name_ka: form.name_ka.trim(),
    short_description_en: form.short_description_en.trim(),
    short_description_ka: form.short_description_ka.trim(),
    story_en: form.story_en.trim(),
    story_ka: form.story_ka.trim(),
    cover_image_url: form.cover_image_url.trim(),
    sort_order: Number(form.sort_order || 0),
  };
}

export default function AdminCollections() {
  const [collections, setCollections] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadCollections = async () => {
      try {
        const data = await getAdminCollections();

        if (!ignore) {
          setCollections(data.collections || []);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load collections");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadCollections();

    return () => {
      ignore = true;
    };
  }, []);

  const sortedCollections = useMemo(
    () =>
      [...collections].sort((a, b) => {
        const sortDifference =
          Number(a.sort_order || 0) - Number(b.sort_order || 0);

        if (sortDifference !== 0) return sortDifference;

        return String(a.name_en || "").localeCompare(String(b.name_en || ""));
      }),
    [collections],
  );

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleChange = (event) => {
    const { name, type, checked, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleEdit = (collection) => {
    setEditingId(collection.id);
    setForm(toFormState(collection));
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = buildPayload(form);
      const data = editingId
        ? await updateAdminCollection(editingId, payload)
        : await createAdminCollection(payload);
      const savedCollection = data.collection;

      setCollections((current) => {
        const exists = current.some((item) => item.id === savedCollection.id);

        if (exists) {
          return current.map((item) =>
            item.id === savedCollection.id ? savedCollection : item,
          );
        }

        return [...current, savedCollection];
      });

      setSuccess(
        editingId
          ? "Collection updated successfully."
          : "Collection created successfully.",
      );
      resetForm();
    } catch (err) {
      setError(err.message || "Failed to save collection");
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (collection) => {
    const confirmed = window.confirm(
      `Deactivate "${collection.name_en || collection.slug}"? It will stop appearing publicly and featured flags will be cleared.`,
    );

    if (!confirmed) return;

    setDeactivatingId(collection.id);
    setError("");
    setSuccess("");

    try {
      await deleteAdminCollection(collection.id);

      setCollections((current) =>
        current.map((item) =>
          item.id === collection.id
            ? {
                ...item,
                is_active: false,
                is_featured_home: false,
                is_featured_nav: false,
              }
            : item,
        ),
      );

      if (editingId === collection.id) {
        resetForm();
      }

      setSuccess("Collection deactivated successfully.");
    } catch (err) {
      setError(err.message || "Failed to deactivate collection");
    } finally {
      setDeactivatingId(null);
    }
  };

  return (
    <div className="container-fluid px-0">
      <div className="mb-4">
        <h2 className="h4 mb-1 text-dark">Collections</h2>
        <p className="text-secondary mb-0">
          Manage collection content, visibility, featured placement, and order.
        </p>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {success ? (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      ) : null}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center gap-3 mb-4">
            <div>
              <h3 className="h5 mb-1 text-dark">
                {editingId ? "Edit Collection" : "New Collection"}
              </h3>
              <p className="text-secondary small mb-0">
                English name, Georgian name, and slug are required.
              </p>
            </div>

            {editingId ? (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel Edit
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-12 col-lg-4">
                <label className="form-label" htmlFor="collection-name-en">
                  Name EN
                </label>
                <input
                  id="collection-name-en"
                  name="name_en"
                  type="text"
                  className="form-control"
                  value={form.name_en}
                  onChange={handleChange}
                  maxLength={180}
                  required
                />
              </div>

              <div className="col-12 col-lg-4">
                <label className="form-label" htmlFor="collection-name-ka">
                  Name KA
                </label>
                <input
                  id="collection-name-ka"
                  name="name_ka"
                  type="text"
                  className="form-control"
                  value={form.name_ka}
                  onChange={handleChange}
                  maxLength={180}
                  required
                />
              </div>

              <div className="col-12 col-lg-4">
                <label className="form-label" htmlFor="collection-slug">
                  Slug
                </label>
                <input
                  id="collection-slug"
                  name="slug"
                  type="text"
                  className="form-control"
                  value={form.slug}
                  onChange={handleChange}
                  maxLength={180}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  placeholder="mikadze-x-nakrebi"
                  required
                />
                <div className="form-text">
                  Lowercase letters, numbers, and hyphens only.
                </div>
              </div>

              <div className="col-12 col-lg-6">
                <label
                  className="form-label"
                  htmlFor="collection-short-description-en"
                >
                  Short Description EN
                </label>
                <textarea
                  id="collection-short-description-en"
                  name="short_description_en"
                  className="form-control"
                  rows="3"
                  value={form.short_description_en}
                  onChange={handleChange}
                  maxLength={500}
                />
              </div>

              <div className="col-12 col-lg-6">
                <label
                  className="form-label"
                  htmlFor="collection-short-description-ka"
                >
                  Short Description KA
                </label>
                <textarea
                  id="collection-short-description-ka"
                  name="short_description_ka"
                  className="form-control"
                  rows="3"
                  value={form.short_description_ka}
                  onChange={handleChange}
                  maxLength={500}
                />
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="collection-story-en">
                  Story EN
                </label>
                <textarea
                  id="collection-story-en"
                  name="story_en"
                  className="form-control"
                  rows="5"
                  value={form.story_en}
                  onChange={handleChange}
                  maxLength={10000}
                />
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="collection-story-ka">
                  Story KA
                </label>
                <textarea
                  id="collection-story-ka"
                  name="story_ka"
                  className="form-control"
                  rows="5"
                  value={form.story_ka}
                  onChange={handleChange}
                  maxLength={10000}
                />
              </div>

              <div className="col-12 col-lg-8">
                <label className="form-label" htmlFor="collection-cover-image">
                  Cover Image Path / URL
                </label>
                <input
                  id="collection-cover-image"
                  name="cover_image_url"
                  type="text"
                  className="form-control"
                  value={form.cover_image_url}
                  onChange={handleChange}
                  maxLength={1000}
                  placeholder="/uploads/..."
                />
              </div>

              <div className="col-12 col-sm-6 col-lg-4">
                <label className="form-label" htmlFor="collection-sort-order">
                  Sort Order
                </label>
                <input
                  id="collection-sort-order"
                  name="sort_order"
                  type="number"
                  className="form-control"
                  value={form.sort_order}
                  onChange={handleChange}
                  min="-100000"
                  max="100000"
                  step="1"
                />
              </div>

              <div className="col-12">
                <div className="d-flex flex-wrap gap-4 pt-2">
                  <div className="form-check">
                    <input
                      id="collection-active"
                      name="is_active"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.is_active}
                      onChange={handleChange}
                    />
                    <label
                      className="form-check-label"
                      htmlFor="collection-active"
                    >
                      Active
                    </label>
                  </div>

                  <div className="form-check">
                    <input
                      id="collection-featured-home"
                      name="is_featured_home"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.is_featured_home}
                      onChange={handleChange}
                    />
                    <label
                      className="form-check-label"
                      htmlFor="collection-featured-home"
                    >
                      Featured on Home
                    </label>
                  </div>

                  <div className="form-check">
                    <input
                      id="collection-featured-nav"
                      name="is_featured_nav"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.is_featured_nav}
                      onChange={handleChange}
                    />
                    <label
                      className="form-check-label"
                      htmlFor="collection-featured-nav"
                    >
                      Featured in Navigation
                    </label>
                  </div>
                </div>
              </div>

              <div className="col-12 pt-2">
                <button
                  type="submit"
                  className="btn btn-dark"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Collection"
                      : "Create Collection"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body border-bottom d-flex justify-content-between align-items-center">
          <div className="fw-semibold text-dark">All Collections</div>
          <span className="badge text-bg-light border">
            {collections.length} item{collections.length !== 1 ? "s" : ""}
          </span>
        </div>

        {loading ? (
          <div className="card-body py-4">
            <div className="d-flex align-items-center gap-3">
              <div
                className="spinner-border spinner-border-sm text-dark"
                role="status"
                aria-hidden="true"
              />
              <span className="text-dark">Loading collections...</span>
            </div>
          </div>
        ) : null}

        {!loading && collections.length === 0 ? (
          <div className="card-body py-4">
            <h3 className="h6 text-dark mb-1">No collections yet</h3>
            <p className="text-secondary mb-0">
              Create the first collection using the form above.
            </p>
          </div>
        ) : null}

        {!loading && collections.length > 0 ? (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Collection</th>
                  <th scope="col">Slug</th>
                  <th scope="col">Products</th>
                  <th scope="col">Order</th>
                  <th scope="col">Placement</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-end">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {sortedCollections.map((collection) => (
                  <tr key={collection.id}>
                    <td>
                      <div className="fw-semibold text-dark">
                        {collection.name_en}
                      </div>
                      <div className="small text-secondary">
                        {collection.name_ka}
                      </div>
                    </td>

                    <td className="text-secondary">{collection.slug}</td>

                    <td>
                      <span className="badge text-bg-light border">
                        {Number(collection.product_count || 0)}
                      </span>
                    </td>

                    <td className="text-dark">
                      {Number(collection.sort_order || 0)}
                    </td>

                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {collection.is_featured_home ? (
                          <span className="badge text-bg-dark">Home</span>
                        ) : null}
                        {collection.is_featured_nav ? (
                          <span className="badge text-bg-light border text-dark">
                            Nav
                          </span>
                        ) : null}
                        {!collection.is_featured_home &&
                        !collection.is_featured_nav ? (
                          <span className="text-secondary">—</span>
                        ) : null}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`badge ${
                          collection.is_active
                            ? "text-bg-success"
                            : "text-bg-secondary"
                        }`}
                      >
                        {collection.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="text-end">
                      <div className="d-inline-flex gap-2">
                        <button
                          type="button"
                          className="btn btn-outline-dark btn-sm"
                          onClick={() => handleEdit(collection)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          onClick={() => handleDeactivate(collection)}
                          disabled={
                            !collection.is_active ||
                            deactivatingId === collection.id
                          }
                        >
                          {deactivatingId === collection.id
                            ? "Deactivating..."
                            : "Deactivate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
}
