import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAdminContentPageById, updateAdminContentPage } from "../adminApi";

const emptyForm = {
  slug: "",
  title_en: "",
  title_ka: "",
  body_en: "",
  body_ka: "",
  meta_title_en: "",
  meta_title_ka: "",
  meta_description_en: "",
  meta_description_ka: "",
  is_published: true,
  show_in_footer: true,
  show_in_menu: false,
  show_in_checkout: false,
  requires_owner_review: true,
  sort_order: 100,
};

export default function AdminContentPageEdit() {
  const { id } = useParams();

  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadPage() {
      setLoading(true);
      setError("");
      setSuccessMessage("");

      try {
        const data = await getAdminContentPageById(id);

        if (!ignore) {
          setForm({
            ...emptyForm,
            ...(data.page || {}),
          });
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load content page");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadPage();

    return () => {
      ignore = true;
    };
  }, [id]);

  const handleTextChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCheckboxChange = (event) => {
    const { name, checked } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: checked,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const payload = {
        title_en: form.title_en,
        title_ka: form.title_ka,
        body_en: form.body_en,
        body_ka: form.body_ka,
        meta_title_en: form.meta_title_en,
        meta_title_ka: form.meta_title_ka,
        meta_description_en: form.meta_description_en,
        meta_description_ka: form.meta_description_ka,
        is_published: form.is_published,
        show_in_footer: form.show_in_footer,
        show_in_menu: form.show_in_menu,
        show_in_checkout: form.show_in_checkout,
        requires_owner_review: form.requires_owner_review,
        sort_order: form.sort_order,
      };

      const data = await updateAdminContentPage(id, payload);

      setForm({
        ...emptyForm,
        ...(data.page || {}),
      });

      setSuccessMessage("Content page updated successfully.");
    } catch (err) {
      setError(err.message || "Failed to update content page");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body py-4">
          <div className="d-flex align-items-center gap-3">
            <div
              className="spinner-border spinner-border-sm text-dark"
              role="status"
              aria-hidden="true"
            />
            <span className="text-dark">Loading content page...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid px-0">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="h4 mb-1 text-dark">Edit Content Page</h2>
          <p className="text-secondary mb-0">
            Update legal, policy, business, and support content.
          </p>
        </div>

        <Link to="/admin/content-pages" className="btn btn-outline-dark">
          Back to Content Pages
        </Link>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      ) : null}

      {successMessage ? (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      ) : null}

      <form onSubmit={handleSubmit}>
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <h3 className="h5 text-dark mb-3">Page Settings</h3>

            <div className="mb-3">
              <label htmlFor="slug" className="form-label fw-medium">
                Slug
              </label>
              <input
                id="slug"
                name="slug"
                type="text"
                className="form-control"
                value={form.slug}
                readOnly
              />
              <div className="form-text">
                Slug is fixed to avoid breaking public links.
              </div>
            </div>

            <div className="mb-3">
              <label htmlFor="sort_order" className="form-label fw-medium">
                Sort order
              </label>
              <input
                id="sort_order"
                name="sort_order"
                type="number"
                className="form-control"
                value={form.sort_order ?? 100}
                onChange={handleTextChange}
                min={0}
                max={10000}
                step={1}
              />
              <div className="form-text">
                Lower numbers appear first in footer and checkout policy links.
              </div>
            </div>

            <div className="row g-3">
              <div className="col-12 col-md-6">
                <div className="form-check">
                  <input
                    id="is_published"
                    name="is_published"
                    type="checkbox"
                    className="form-check-input"
                    checked={Boolean(form.is_published)}
                    onChange={handleCheckboxChange}
                  />
                  <label htmlFor="is_published" className="form-check-label">
                    Published
                  </label>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="form-check">
                  <input
                    id="show_in_footer"
                    name="show_in_footer"
                    type="checkbox"
                    className="form-check-input"
                    checked={Boolean(form.show_in_footer)}
                    onChange={handleCheckboxChange}
                  />
                  <label htmlFor="show_in_footer" className="form-check-label">
                    Show in footer
                  </label>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="form-check">
                  <input
                    id="show_in_menu"
                    name="show_in_menu"
                    type="checkbox"
                    className="form-check-input"
                    checked={Boolean(form.show_in_menu)}
                    onChange={handleCheckboxChange}
                  />
                  <label htmlFor="show_in_menu" className="form-check-label">
                    Show in menu
                  </label>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="form-check">
                  <input
                    id="show_in_checkout"
                    name="show_in_checkout"
                    type="checkbox"
                    className="form-check-input"
                    checked={Boolean(form.show_in_checkout)}
                    onChange={handleCheckboxChange}
                  />
                  <label
                    htmlFor="show_in_checkout"
                    className="form-check-label"
                  >
                    Show in checkout links
                  </label>
                </div>
              </div>

              <div className="col-12 col-md-6">
                <div className="form-check">
                  <input
                    id="requires_owner_review"
                    name="requires_owner_review"
                    type="checkbox"
                    className="form-check-input"
                    checked={Boolean(form.requires_owner_review)}
                    onChange={handleCheckboxChange}
                  />
                  <label
                    htmlFor="requires_owner_review"
                    className="form-check-label"
                  >
                    Requires owner review
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <h3 className="h5 text-dark mb-3">Visible Content</h3>

            <div className="row g-4">
              <div className="col-12 col-lg-6">
                <label htmlFor="title_en" className="form-label fw-medium">
                  Title EN
                </label>
                <input
                  id="title_en"
                  name="title_en"
                  type="text"
                  className="form-control"
                  value={form.title_en}
                  onChange={handleTextChange}
                  maxLength={255}
                  required
                />
              </div>

              <div className="col-12 col-lg-6">
                <label htmlFor="title_ka" className="form-label fw-medium">
                  Title KA
                </label>
                <input
                  id="title_ka"
                  name="title_ka"
                  type="text"
                  className="form-control"
                  value={form.title_ka}
                  onChange={handleTextChange}
                  maxLength={255}
                  required
                />
              </div>

              <div className="col-12 col-lg-6">
                <label htmlFor="body_en" className="form-label fw-medium">
                  Body EN
                </label>
                <textarea
                  id="body_en"
                  name="body_en"
                  className="form-control"
                  rows={14}
                  value={form.body_en}
                  onChange={handleTextChange}
                  required
                />
              </div>

              <div className="col-12 col-lg-6">
                <label htmlFor="body_ka" className="form-label fw-medium">
                  Body KA
                </label>
                <textarea
                  id="body_ka"
                  name="body_ka"
                  className="form-control"
                  rows={14}
                  value={form.body_ka}
                  onChange={handleTextChange}
                  required
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <h3 className="h5 text-dark mb-3">SEO Fields</h3>

            <div className="row g-4">
              <div className="col-12 col-lg-6">
                <label htmlFor="meta_title_en" className="form-label fw-medium">
                  Meta Title EN
                </label>
                <input
                  id="meta_title_en"
                  name="meta_title_en"
                  type="text"
                  className="form-control"
                  value={form.meta_title_en || ""}
                  onChange={handleTextChange}
                  maxLength={255}
                />
              </div>

              <div className="col-12 col-lg-6">
                <label htmlFor="meta_title_ka" className="form-label fw-medium">
                  Meta Title KA
                </label>
                <input
                  id="meta_title_ka"
                  name="meta_title_ka"
                  type="text"
                  className="form-control"
                  value={form.meta_title_ka || ""}
                  onChange={handleTextChange}
                  maxLength={255}
                />
              </div>

              <div className="col-12 col-lg-6">
                <label
                  htmlFor="meta_description_en"
                  className="form-label fw-medium"
                >
                  Meta Description EN
                </label>
                <textarea
                  id="meta_description_en"
                  name="meta_description_en"
                  className="form-control"
                  rows={4}
                  value={form.meta_description_en || ""}
                  onChange={handleTextChange}
                  maxLength={320}
                />
                <div className="form-text">Maximum 320 characters.</div>
              </div>

              <div className="col-12 col-lg-6">
                <label
                  htmlFor="meta_description_ka"
                  className="form-label fw-medium"
                >
                  Meta Description KA
                </label>
                <textarea
                  id="meta_description_ka"
                  name="meta_description_ka"
                  className="form-control"
                  rows={4}
                  value={form.meta_description_ka || ""}
                  onChange={handleTextChange}
                  maxLength={320}
                />
                <div className="form-text">Maximum 320 characters.</div>
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row gap-2 justify-content-end">
          <Link to="/admin/content-pages" className="btn btn-outline-dark">
            Cancel
          </Link>

          <button type="submit" className="btn btn-dark" disabled={saving}>
            {saving ? "Saving..." : "Save Content Page"}
          </button>
        </div>
      </form>
    </div>
  );
}
