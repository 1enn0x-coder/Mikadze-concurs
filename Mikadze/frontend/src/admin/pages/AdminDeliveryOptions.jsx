import { useEffect, useMemo, useState } from "react";
import {
  createAdminDeliveryOption,
  deleteAdminDeliveryOption,
  getAdminDeliveryOptions,
  updateAdminDeliveryOption,
} from "../adminApi";

const EMPTY_FORM = {
  name_en: "",
  name_ka: "",
  description_en: "",
  description_ka: "",
  price_gel: "0.00",
  is_active: true,
  sort_order: "0",
};

function toFormState(option) {
  return {
    name_en: option.name_en || "",
    name_ka: option.name_ka || "",
    description_en: option.description_en || "",
    description_ka: option.description_ka || "",
    price_gel: String(Number(option.price_gel || 0).toFixed(2)),
    is_active: Boolean(option.is_active),
    sort_order: String(Number(option.sort_order || 0)),
  };
}

function buildPayload(form) {
  return {
    name_en: form.name_en.trim(),
    name_ka: form.name_ka.trim(),
    description_en: form.description_en.trim(),
    description_ka: form.description_ka.trim(),
    price_gel: Number(form.price_gel),
    is_active: Boolean(form.is_active),
    sort_order: Number(form.sort_order || 0),
  };
}

function buildPayloadFromOption(option, isActive) {
  return {
    name_en: String(option.name_en || "").trim(),
    name_ka: String(option.name_ka || "").trim(),
    description_en: String(option.description_en || "").trim(),
    description_ka: String(option.description_ka || "").trim(),
    price_gel: Number(option.price_gel || 0),
    is_active: isActive,
    sort_order: Number(option.sort_order || 0),
  };
}

function formatGel(value) {
  return `${Number(value || 0).toFixed(2)} GEL`;
}

export default function AdminDeliveryOptions() {
  const [deliveryOptions, setDeliveryOptions] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingStatusId, setChangingStatusId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let ignore = false;

    const loadDeliveryOptions = async () => {
      try {
        const data = await getAdminDeliveryOptions();

        if (!ignore) {
          setDeliveryOptions(data.delivery_options || []);
          setError("");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load delivery options");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadDeliveryOptions();

    return () => {
      ignore = true;
    };
  }, []);

  const sortedDeliveryOptions = useMemo(
    () =>
      [...deliveryOptions].sort((a, b) => {
        const orderDifference =
          Number(a.sort_order || 0) - Number(b.sort_order || 0);

        if (orderDifference !== 0) return orderDifference;

        const priceDifference =
          Number(a.price_gel || 0) - Number(b.price_gel || 0);

        if (priceDifference !== 0) return priceDifference;

        return Number(a.id || 0) - Number(b.id || 0);
      }),
    [deliveryOptions],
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

  const handleEdit = (option) => {
    setEditingId(option.id);
    setForm(toFormState(option));
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const price = Number(form.price_gel);
    const sortOrder = Number(form.sort_order || 0);

    if (!Number.isFinite(price) || price < 0 || price > 999999) {
      setError("Delivery price must be between 0 and 999999 GEL.");
      return;
    }

    if (!Number.isInteger(sortOrder) || sortOrder < -100000 || sortOrder > 100000) {
      setError("Sort order must be an integer between -100000 and 100000.");
      return;
    }

    setSaving(true);

    try {
      const payload = buildPayload(form);
      const data = editingId
        ? await updateAdminDeliveryOption(editingId, payload)
        : await createAdminDeliveryOption(payload);
      const savedOption = data.delivery_option;

      setDeliveryOptions((current) => {
        const exists = current.some((item) => item.id === savedOption.id);

        if (exists) {
          return current.map((item) =>
            item.id === savedOption.id ? savedOption : item,
          );
        }

        return [...current, savedOption];
      });

      setSuccess(
        editingId
          ? "Delivery option updated successfully."
          : "Delivery option created successfully.",
      );
      resetForm();
    } catch (err) {
      setError(err.message || "Failed to save delivery option");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (option, nextActive) => {
    if (!nextActive) {
      const confirmed = window.confirm(
        `Deactivate "${option.name_en}"? Customers will no longer be able to select it at checkout.`,
      );

      if (!confirmed) return;
    }

    setChangingStatusId(option.id);
    setError("");
    setSuccess("");

    try {
      const data = nextActive
        ? await updateAdminDeliveryOption(
            option.id,
            buildPayloadFromOption(option, true),
          )
        : await deleteAdminDeliveryOption(option.id);

      const updatedOption = nextActive
        ? data.delivery_option
        : { ...option, is_active: false };

      setDeliveryOptions((current) =>
        current.map((item) =>
          item.id === option.id ? updatedOption : item,
        ),
      );

      if (editingId === option.id) {
        setForm((current) => ({ ...current, is_active: nextActive }));
      }

      setSuccess(
        nextActive
          ? "Delivery option activated successfully."
          : "Delivery option deactivated successfully.",
      );
    } catch (err) {
      setError(err.message || "Failed to update delivery option status");
    } finally {
      setChangingStatusId(null);
    }
  };

  return (
    <div className="container-fluid px-0">
      <div className="mb-4">
        <h2 className="h4 mb-1 text-dark">Delivery Options</h2>
        <p className="text-secondary mb-0">
          Manage checkout delivery names, descriptions, prices, visibility, and order.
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
                {editingId ? "Edit Delivery Option" : "New Delivery Option"}
              </h3>
              <p className="text-secondary small mb-0">
                English name, Georgian name, and price are required.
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
              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="delivery-name-en">
                  Name EN
                </label>
                <input
                  id="delivery-name-en"
                  name="name_en"
                  type="text"
                  className="form-control"
                  value={form.name_en}
                  onChange={handleChange}
                  maxLength={120}
                  required
                />
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="delivery-name-ka">
                  Name KA
                </label>
                <input
                  id="delivery-name-ka"
                  name="name_ka"
                  type="text"
                  className="form-control"
                  value={form.name_ka}
                  onChange={handleChange}
                  maxLength={120}
                  required
                />
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="delivery-description-en">
                  Description EN
                </label>
                <textarea
                  id="delivery-description-en"
                  name="description_en"
                  className="form-control"
                  rows={3}
                  value={form.description_en}
                  onChange={handleChange}
                  maxLength={500}
                />
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="delivery-description-ka">
                  Description KA
                </label>
                <textarea
                  id="delivery-description-ka"
                  name="description_ka"
                  className="form-control"
                  rows={3}
                  value={form.description_ka}
                  onChange={handleChange}
                  maxLength={500}
                />
              </div>

              <div className="col-12 col-md-4">
                <label className="form-label" htmlFor="delivery-price-gel">
                  Price GEL
                </label>
                <input
                  id="delivery-price-gel"
                  name="price_gel"
                  type="number"
                  className="form-control"
                  min="0"
                  max="999999"
                  step="0.01"
                  value={form.price_gel}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-12 col-md-4">
                <label className="form-label" htmlFor="delivery-sort-order">
                  Sort Order
                </label>
                <input
                  id="delivery-sort-order"
                  name="sort_order"
                  type="number"
                  className="form-control"
                  min="-100000"
                  max="100000"
                  step="1"
                  value={form.sort_order}
                  onChange={handleChange}
                />
                <div className="form-text">Lower values appear first.</div>
              </div>

              <div className="col-12 col-md-4 d-flex align-items-end">
                <div className="form-check mb-2">
                  <input
                    id="delivery-is-active"
                    name="is_active"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.is_active}
                    onChange={handleChange}
                  />
                  <label className="form-check-label" htmlFor="delivery-is-active">
                    Active
                  </label>
                </div>
              </div>
            </div>

            <div className="d-flex gap-2 mt-4">
              <button type="submit" className="btn btn-dark" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Delivery Option"
                    : "Create Delivery Option"}
              </button>

              {editingId ? (
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          <div className="d-flex justify-content-between align-items-center px-4 py-3 border-bottom">
            <div>
              <h3 className="h5 mb-1 text-dark">Existing Delivery Options</h3>
              <p className="text-secondary small mb-0">
                {loading
                  ? "Loading..."
                  : `${deliveryOptions.length} delivery option${deliveryOptions.length === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="p-4 text-secondary">Loading delivery options...</div>
          ) : sortedDeliveryOptions.length === 0 ? (
            <div className="p-4 text-secondary">
              No delivery options yet. Create the first one above.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="px-4">Delivery Option</th>
                    <th>Price</th>
                    <th>Order</th>
                    <th>Status</th>
                    <th className="text-end px-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedDeliveryOptions.map((option) => (
                    <tr key={option.id}>
                      <td className="px-4">
                        <div className="fw-semibold text-dark">
                          {option.name_en}
                        </div>
                        <div className="small text-secondary">
                          {option.name_ka}
                        </div>
                        {option.description_en ? (
                          <div className="small text-secondary mt-1">
                            {option.description_en}
                          </div>
                        ) : null}
                      </td>
                      <td className="text-nowrap fw-medium">
                        {formatGel(option.price_gel)}
                      </td>
                      <td>{Number(option.sort_order || 0)}</td>
                      <td>
                        <span
                          className={`badge ${
                            option.is_active
                              ? "text-bg-success"
                              : "text-bg-secondary"
                          }`}
                        >
                          {option.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="text-end px-4">
                        <div className="d-inline-flex flex-wrap justify-content-end gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-dark btn-sm"
                            onClick={() => handleEdit(option)}
                            disabled={changingStatusId === option.id}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className={`btn btn-sm ${
                              option.is_active
                                ? "btn-outline-danger"
                                : "btn-outline-success"
                            }`}
                            onClick={() =>
                              handleStatusChange(option, !option.is_active)
                            }
                            disabled={changingStatusId === option.id}
                          >
                            {changingStatusId === option.id
                              ? "Saving..."
                              : option.is_active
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
          )}
        </div>
      </div>
    </div>
  );
}
