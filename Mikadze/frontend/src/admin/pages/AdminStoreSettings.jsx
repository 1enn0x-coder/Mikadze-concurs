import { useEffect, useState } from "react";
import {
  getAdminStoreSettings,
  updateAdminStoreSettings,
} from "../adminApi";

const EMPTY_FORM = {
  store_name_en: "",
  store_name_ka: "",
  phone: "",
  email: "",
  address_en: "",
  address_ka: "",
  instagram_url: "",
  facebook_url: "",
  tiktok_url: "",
  footer_text_en: "",
  footer_text_ka: "",
};

const URL_FIELDS = ["instagram_url", "facebook_url", "tiktok_url"];

function toForm(settings) {
  return Object.fromEntries(
    Object.keys(EMPTY_FORM).map((key) => [key, settings?.[key] || ""]),
  );
}

function validateHttpUrl(value) {
  if (!value.trim()) {
    return true;
  }

  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function AdminStoreSettings() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getAdminStoreSettings()
      .then((data) => {
        if (cancelled) {
          return;
        }

        setForm(toForm(data.settings));
        setUpdatedAt(data.settings?.updated_at || null);
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(requestError.message || "Failed to load store settings.");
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

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const invalidUrlField = URL_FIELDS.find(
      (field) => !validateHttpUrl(form[field]),
    );

    if (invalidUrlField) {
      setError("Social links must be valid HTTP or HTTPS URLs.");
      return;
    }

    setSaving(true);

    try {
      const data = await updateAdminStoreSettings(form);
      setForm(toForm(data.settings));
      setUpdatedAt(data.settings?.updated_at || null);
      setSuccess(data.message || "Store settings updated successfully.");
    } catch (requestError) {
      setError(requestError.message || "Failed to update store settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="mb-0">Loading store settings...</p>;
  }

  return (
    <div className="mx-auto" style={{ maxWidth: 960 }}>
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
        <div>
          <h2 className="mb-1">Store Settings</h2>
          <p className="mb-0 text-secondary">
            Manage public store identity, contact details, social links, and
            footer text.
          </p>
        </div>

        {updatedAt ? (
          <small className="text-secondary">
            Last updated {new Date(updatedAt).toLocaleString()}
          </small>
        ) : null}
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

      <form onSubmit={handleSubmit}>
        <section className="border rounded p-4 mb-4">
          <h5 className="mb-3">Store Identity</h5>

          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="store_name_en">
                Store Name EN
              </label>
              <input
                id="store_name_en"
                name="store_name_en"
                className="form-control"
                value={form.store_name_en}
                onChange={updateField}
                maxLength={160}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="store_name_ka">
                Store Name KA
              </label>
              <input
                id="store_name_ka"
                name="store_name_ka"
                className="form-control"
                value={form.store_name_ka}
                onChange={updateField}
                maxLength={160}
              />
            </div>
          </div>
        </section>

        <section className="border rounded p-4 mb-4">
          <h5 className="mb-3">Contact Details</h5>

          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="phone">
                Phone
              </label>
              <input
                id="phone"
                name="phone"
                className="form-control"
                value={form.phone}
                onChange={updateField}
                maxLength={80}
                placeholder="+995 ..."
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                className="form-control"
                value={form.email}
                onChange={updateField}
                maxLength={255}
                placeholder="hello@mikadze.ge"
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="address_en">
                Address EN
              </label>
              <textarea
                id="address_en"
                name="address_en"
                className="form-control"
                rows={3}
                value={form.address_en}
                onChange={updateField}
                maxLength={500}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="address_ka">
                Address KA
              </label>
              <textarea
                id="address_ka"
                name="address_ka"
                className="form-control"
                rows={3}
                value={form.address_ka}
                onChange={updateField}
                maxLength={500}
              />
            </div>
          </div>
        </section>

        <section className="border rounded p-4 mb-4">
          <h5 className="mb-1">Social Links</h5>
          <p className="small text-secondary mb-3">
            Leave a field empty to hide that social link. Use a full HTTP or
            HTTPS URL.
          </p>

          <div className="row g-3">
            <div className="col-12">
              <label className="form-label" htmlFor="instagram_url">
                Instagram URL
              </label>
              <input
                id="instagram_url"
                name="instagram_url"
                type="url"
                className="form-control"
                value={form.instagram_url}
                onChange={updateField}
                maxLength={1000}
                placeholder="https://instagram.com/..."
              />
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="facebook_url">
                Facebook URL
              </label>
              <input
                id="facebook_url"
                name="facebook_url"
                type="url"
                className="form-control"
                value={form.facebook_url}
                onChange={updateField}
                maxLength={1000}
                placeholder="https://facebook.com/..."
              />
            </div>

            <div className="col-12">
              <label className="form-label" htmlFor="tiktok_url">
                TikTok URL
              </label>
              <input
                id="tiktok_url"
                name="tiktok_url"
                type="url"
                className="form-control"
                value={form.tiktok_url}
                onChange={updateField}
                maxLength={1000}
                placeholder="https://tiktok.com/@..."
              />
            </div>
          </div>
        </section>

        <section className="border rounded p-4 mb-4">
          <h5 className="mb-3">Footer Text</h5>

          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="footer_text_en">
                Footer Text EN
              </label>
              <textarea
                id="footer_text_en"
                name="footer_text_en"
                className="form-control"
                rows={4}
                value={form.footer_text_en}
                onChange={updateField}
                maxLength={500}
              />
            </div>

            <div className="col-12 col-md-6">
              <label className="form-label" htmlFor="footer_text_ka">
                Footer Text KA
              </label>
              <textarea
                id="footer_text_ka"
                name="footer_text_ka"
                className="form-control"
                rows={4}
                value={form.footer_text_ka}
                onChange={updateField}
                maxLength={500}
              />
            </div>
          </div>
        </section>

        <div className="d-flex justify-content-end">
          <button type="submit" className="btn btn-dark px-4" disabled={saving}>
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
