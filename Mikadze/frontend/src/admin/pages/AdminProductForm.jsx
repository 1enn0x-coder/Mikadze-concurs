import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createAdminCategory,
  createAdminProduct,
  getAdminCategories,
  getAdminCollections,
  getAdminProductById,
  updateAdminProduct,
  uploadAdminProductImage,
} from "../adminApi";
import SafeImage from "../../components/SafeImage";

const ALL_COLORS = "all";
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

const EMPTY_VARIANT = {
  id: null,
  color_key: "",
  color_name_en: "",
  color_name_ka: "",
  color_hex: "",
  size: "",
  price: "",
  stock_quantity: "",
  is_active: true,
};

const EMPTY_IMAGE = {
  image_url: "",
  image_type: "standard",
  color_key: ALL_COLORS,
  alt_text_en: "",
  alt_text_ka: "",
  is_active: true,
};

const EMPTY_FORM = {
  category_id: "",
  collection_id: "",
  name_en: "",
  name_ka: "",
  slug: "",
  description_en: "",
  description_ka: "",
  sort_order: "0",
  seo_title_en: "",
  seo_title_ka: "",
  seo_description_en: "",
  seo_description_ka: "",
  is_active: true,
  images: [{ ...EMPTY_IMAGE }],
  variants: [{ ...EMPTY_VARIANT }],
};

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getDisplayName(item, fallback) {
  const en = item?.name_en || item?.name || "";
  const ka = item?.name_ka || "";

  if (en && ka && en !== ka) return `${en} / ${ka}`;
  return en || ka || fallback;
}

function sortByDisplayName(items, fallback) {
  return [...items].sort((a, b) =>
    getDisplayName(a, fallback).localeCompare(getDisplayName(b, fallback)),
  );
}

function normalizeColorKey(value) {
  return slugify(value);
}

function isAllowedLocalImagePath(value) {
  const path = String(value || "").trim();

  if (!path.startsWith("/uploads/products/") || path.includes("..")) {
    return false;
  }

  return /\.(jpg|jpeg|png|webp)(?:\?.*)?$/i.test(path);
}

function getUploadStatusClass(status) {
  if (!status) return "form-text mb-0";
  if (status.type === "error") return "text-danger small mb-0";
  if (status.type === "success") return "text-success small mb-0";
  return "form-text mb-0";
}

function toFormState(product) {
  return {
    category_id: product.category_id ? String(product.category_id) : "",
    collection_id: product.collection_id
      ? String(product.collection_id)
      : "",
    name_en: product.name_en || "",
    name_ka: product.name_ka || "",
    slug: product.slug || "",
    description_en: product.description_en || "",
    description_ka: product.description_ka || "",
    sort_order: String(product.sort_order ?? 0),
    seo_title_en: product.seo_title_en || "",
    seo_title_ka: product.seo_title_ka || "",
    seo_description_en: product.seo_description_en || "",
    seo_description_ka: product.seo_description_ka || "",
    is_active: Boolean(product.is_active),
    images:
      product.images?.length > 0
        ? product.images.map((image) => ({
            image_url: image.url || image.image_url || "",
            image_type:
              image.image_type || (image.is_cover ? "card_cover" : "standard"),
            color_key:
              image.color_key || image.color || ALL_COLORS,
            alt_text_en: image.alt_text_en || "",
            alt_text_ka: image.alt_text_ka || "",
            is_active:
              image.is_active === undefined ? true : Boolean(image.is_active),
          }))
        : [{ ...EMPTY_IMAGE }],
    variants:
      product.variants?.length > 0
        ? product.variants.map((variant) => ({
            id: variant.id || null,
            color_key: variant.color_key || variant.color || "",
            color_name_en:
              variant.color_name_en || variant.color || variant.color_key || "",
            color_name_ka:
              variant.color_name_ka || variant.color || variant.color_key || "",
            color_hex: variant.color_hex || "",
            size: variant.size || "",
            price:
              variant.price === null || variant.price === undefined
                ? ""
                : String(variant.price),
            stock_quantity: String(
              variant.stock_quantity ?? variant.stock ?? "",
            ),
            is_active: Boolean(variant.is_active),
          }))
        : [{ ...EMPTY_VARIANT }],
  };
}

export default function AdminProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [loadingPage, setLoadingPage] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [imageUploadStatus, setImageUploadStatus] = useState({});

  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryForm, setNewCategoryForm] = useState({
    name_en: "",
    name_ka: "",
  });
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState("");

  const isUploadingImages = useMemo(
    () => Object.values(imageUploadStatus).some((status) => status?.uploading),
    [imageUploadStatus],
  );

  const colorOptions = useMemo(() => {
    const byKey = new Map();

    form.variants.forEach((variant) => {
      const key = normalizeColorKey(variant.color_key);
      if (!key || byKey.has(key)) return;

      byKey.set(key, {
        key,
        label: variant.color_name_en.trim()
          ? `${variant.color_name_en.trim()} (${key})`
          : key,
      });
    });

    return [...byKey.values()];
  }, [form.variants]);

  useEffect(() => {
    let ignore = false;

    const loadPageData = async () => {
      setLoadingPage(true);
      setError("");

      try {
        const [categoriesData, collectionsData, productData] =
          await Promise.all([
            getAdminCategories(),
            getAdminCollections(),
            isEditMode ? getAdminProductById(id) : Promise.resolve(null),
          ]);

        if (ignore) return;

        setCategories(
          sortByDisplayName(categoriesData.categories || [], "Category"),
        );
        setCollections(
          sortByDisplayName(collectionsData.collections || [], "Collection"),
        );

        if (isEditMode && productData?.product) {
          setForm(toFormState(productData.product));
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Failed to load product form");
        }
      } finally {
        if (!ignore) setLoadingPage(false);
      }
    };

    loadPageData();

    return () => {
      ignore = true;
    };
  }, [id, isEditMode]);

  const handleFieldChange = (event) => {
    const { name, type, value, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageChange = (index, field, value) => {
    setForm((current) => ({
      ...current,
      images: current.images.map((image, imageIndex) =>
        imageIndex === index ? { ...image, [field]: value } : image,
      ),
    }));
  };

  const handleVariantChange = (index, field, value) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, [field]: value } : variant,
      ),
    }));
  };

  const handleImageUpload = async (index, file) => {
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageUploadStatus((current) => ({
        ...current,
        [index]: {
          uploading: false,
          type: "error",
          text: "Only JPG, PNG, and WEBP images are allowed.",
        },
      }));
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setImageUploadStatus((current) => ({
        ...current,
        [index]: {
          uploading: false,
          type: "error",
          text: "Image is too large. Maximum size is 5MB.",
        },
      }));
      return;
    }

    try {
      setImageUploadStatus((current) => ({
        ...current,
        [index]: {
          uploading: true,
          type: "info",
          text: "Uploading image...",
        },
      }));

      const data = await uploadAdminProductImage(file);

      if (!data?.imageUrl) {
        throw new Error("Upload completed but image path was not returned.");
      }

      handleImageChange(index, "image_url", data.imageUrl);

      setImageUploadStatus((current) => ({
        ...current,
        [index]: {
          uploading: false,
          type: "success",
          text: "Image uploaded successfully.",
        },
      }));
    } catch (err) {
      setImageUploadStatus((current) => ({
        ...current,
        [index]: {
          uploading: false,
          type: "error",
          text: err.message || "Failed to upload image.",
        },
      }));
    }
  };

  const addImageRow = () => {
    setForm((current) => ({
      ...current,
      images: [...current.images, { ...EMPTY_IMAGE }],
    }));
  };

  const removeImageRow = (index) => {
    setForm((current) => {
      const nextImages = current.images.filter((_, itemIndex) => itemIndex !== index);
      return {
        ...current,
        images: nextImages.length > 0 ? nextImages : [{ ...EMPTY_IMAGE }],
      };
    });

    setImageUploadStatus({});
  };

  const addVariantRow = () => {
    setForm((current) => ({
      ...current,
      variants: [...current.variants, { ...EMPTY_VARIANT }],
    }));
  };

  const removeVariantRow = (index) => {
    setForm((current) => {
      const nextVariants = current.variants.filter(
        (_, itemIndex) => itemIndex !== index,
      );

      return {
        ...current,
        variants:
          nextVariants.length > 0 ? nextVariants : [{ ...EMPTY_VARIANT }],
      };
    });
  };

  const handleCreateCategory = async () => {
    const nameEn = newCategoryForm.name_en.trim();
    const nameKa = newCategoryForm.name_ka.trim();

    setCategoryError("");

    if (!nameEn || !nameKa) {
      setCategoryError("English and Georgian category names are required.");
      return;
    }

    try {
      setCreatingCategory(true);
      const data = await createAdminCategory({
        name_en: nameEn,
        name_ka: nameKa,
      });
      const category = data.category;

      setCategories((current) =>
        sortByDisplayName([...current, category], "Category"),
      );
      setForm((current) => ({
        ...current,
        category_id: String(category.id),
      }));
      setNewCategoryForm({ name_en: "", name_ka: "" });
      setShowAddCategory(false);
    } catch (err) {
      setCategoryError(err.message || "Failed to create category.");
    } finally {
      setCreatingCategory(false);
    }
  };

  const validateForm = () => {
    if (isUploadingImages) return "Please wait until image upload finishes.";
    if (!form.category_id) return "Category is required.";
    if (!form.name_en.trim()) return "English product name is required.";
    if (!form.name_ka.trim()) return "Georgian product name is required.";
    if (!form.slug.trim()) return "Slug is required.";

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      return "Slug can contain only lowercase letters, numbers, and hyphens.";
    }

    if (!Number.isInteger(Number(form.sort_order))) {
      return "Sort order must be an integer.";
    }

    const nonEmptyImages = form.images.filter((image) => image.image_url.trim());

    if (nonEmptyImages.length === 0) {
      return "At least one uploaded product image is required.";
    }

    if (!nonEmptyImages.some((image) => image.image_type === "standard")) {
      return "At least one Standard image is required.";
    }

    const coverScopes = new Set();

    for (let index = 0; index < nonEmptyImages.length; index += 1) {
      const image = nonEmptyImages[index];

      if (!isAllowedLocalImagePath(image.image_url)) {
        return `Image ${index + 1}: use a local /uploads/products JPG, PNG, or WEBP path.`;
      }

      if (image.alt_text_en.trim().length > 255 || image.alt_text_ka.trim().length > 255) {
        return `Image ${index + 1}: alt text is too long.`;
      }

      if (image.image_type === "card_cover") {
        const scope = image.color_key || ALL_COLORS;
        if (coverScopes.has(scope)) {
          return `Only one Card Cover is allowed for ${scope}.`;
        }
        coverScopes.add(scope);
      }
    }

    if (form.variants.length === 0) return "At least one variant is required.";

    const variantKeys = new Set();
    const colorDefinitions = new Map();

    for (let index = 0; index < form.variants.length; index += 1) {
      const variant = form.variants[index];
      const colorKey = normalizeColorKey(variant.color_key);
      const colorNameEn = variant.color_name_en.trim();
      const colorNameKa = variant.color_name_ka.trim();
      const colorHex = variant.color_hex.trim().toUpperCase();
      const size = variant.size.trim();

      if (!colorKey) return `Variant ${index + 1}: color key is required.`;
      if (!colorNameEn) return `Variant ${index + 1}: English color name is required.`;
      if (!colorNameKa) return `Variant ${index + 1}: Georgian color name is required.`;
      if (colorHex && !/^#[0-9A-F]{6}$/.test(colorHex)) {
        return `Variant ${index + 1}: color hex must use #RRGGBB format.`;
      }
      if (!size) return `Variant ${index + 1}: size is required.`;
      if (variant.price === "" || Number(variant.price) < 0 || Number.isNaN(Number(variant.price))) {
        return `Variant ${index + 1}: price must be 0 or greater.`;
      }
      if (
        variant.stock_quantity === "" ||
        !Number.isInteger(Number(variant.stock_quantity)) ||
        Number(variant.stock_quantity) < 0
      ) {
        return `Variant ${index + 1}: stock must be a non-negative integer.`;
      }

      const existingDefinition = colorDefinitions.get(colorKey);
      const currentDefinition = `${colorNameEn}__${colorNameKa}__${colorHex}`;

      if (existingDefinition && existingDefinition !== currentDefinition) {
        return `Variant ${index + 1}: variants using color key "${colorKey}" must use identical color names and hex.`;
      }
      colorDefinitions.set(colorKey, currentDefinition);

      const variantKey = `${colorKey}__${size.toLowerCase()}`;
      if (variantKeys.has(variantKey)) {
        return `Duplicate variant combination found: ${colorNameEn} / ${size}.`;
      }
      variantKeys.add(variantKey);
    }

    for (let index = 0; index < nonEmptyImages.length; index += 1) {
      const image = nonEmptyImages[index];
      if (image.color_key !== ALL_COLORS && !colorDefinitions.has(image.color_key)) {
        return `Image ${index + 1}: assigned color must match an existing variant color key.`;
      }
    }

    return "";
  };

  const buildPayload = () => ({
    category_id: Number(form.category_id),
    collection_id: form.collection_id ? Number(form.collection_id) : null,
    name_en: form.name_en.trim(),
    name_ka: form.name_ka.trim(),
    slug: form.slug.trim(),
    description_en: form.description_en.trim(),
    description_ka: form.description_ka.trim(),
    is_active: form.is_active,
    sort_order: Number(form.sort_order || 0),
    seo_title_en: form.seo_title_en.trim(),
    seo_title_ka: form.seo_title_ka.trim(),
    seo_description_en: form.seo_description_en.trim(),
    seo_description_ka: form.seo_description_ka.trim(),
    images: form.images
      .filter((image) => image.image_url.trim())
      .map((image, index) => ({
        url: image.image_url.trim(),
        image_type: image.image_type,
        color_key: image.color_key || ALL_COLORS,
        alt_text_en: image.alt_text_en.trim(),
        alt_text_ka: image.alt_text_ka.trim(),
        sort_order: index + 1,
        is_active: image.is_active,
      })),
    variants: form.variants.map((variant) => ({
      ...(variant.id ? { id: Number(variant.id) } : {}),
      color_key: normalizeColorKey(variant.color_key),
      color_name_en: variant.color_name_en.trim(),
      color_name_ka: variant.color_name_ka.trim(),
      color_hex: variant.color_hex.trim().toUpperCase() || null,
      size: variant.size.trim(),
      price: Number(variant.price),
      stock_quantity: Number(variant.stock_quantity),
      is_active: variant.is_active,
    })),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      const payload = buildPayload();

      if (isEditMode) {
        await updateAdminProduct(id, payload);
      } else {
        await createAdminProduct(payload);
      }

      navigate("/admin/products", { replace: true });
    } catch (err) {
      setError(err.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  if (loadingPage) {
    return (
      <div className="card border-0 shadow-sm" role="status">
        <div className="card-body py-4 d-flex align-items-center gap-3">
          <div className="spinner-border spinner-border-sm text-dark" aria-hidden="true" />
          <span className="text-secondary">Loading product form...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid px-0" aria-labelledby="admin-product-title">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <h1 id="admin-product-title" className="h4 mb-1 text-dark fw-semibold">
            {isEditMode ? "Edit Product" : "New Product"}
          </h1>
          <p className="text-secondary mb-0">
            Manage catalog data, local images, color variants, stock, and SEO.
          </p>
        </div>

        <Link to="/admin/products" className="btn btn-outline-secondary">
          Back to Products
        </Link>
      </div>

      <form className="d-grid gap-4" onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="alert alert-danger mb-0" role="alert">
            {error}
          </div>
        ) : null}

        <div className="card border-0 shadow-sm">
          <div className="card-header bg-light py-3">
            <h2 className="h6 mb-0 text-dark fw-semibold">General Information</h2>
          </div>

          <div className="card-body p-4">
            <div className="row g-3">
              <div className="col-12 col-lg-6">
                <label className="form-label fw-medium" htmlFor="category_id">
                  Category
                </label>
                <div className="d-flex gap-2">
                  <select
                    id="category_id"
                    name="category_id"
                    className="form-select"
                    value={form.category_id}
                    onChange={handleFieldChange}
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {getDisplayName(category, "Category")}
                        {category.is_active === false ? " (inactive)" : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline-dark"
                    onClick={() => setShowAddCategory((current) => !current)}
                  >
                    {showAddCategory ? "Close" : "Add"}
                  </button>
                </div>
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label fw-medium" htmlFor="collection_id">
                  Collection
                </label>
                <select
                  id="collection_id"
                  name="collection_id"
                  className="form-select"
                  value={form.collection_id}
                  onChange={handleFieldChange}
                >
                  <option value="">No collection</option>
                  {collections.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {getDisplayName(collection, "Collection")}
                      {collection.is_active === false ? " (inactive)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {showAddCategory ? (
                <div className="col-12">
                  <div className="border rounded-3 p-3 bg-light-subtle">
                    <div className="row g-3 align-items-end">
                      <div className="col-12 col-md-5">
                        <label className="form-label" htmlFor="new-category-en">
                          New Category EN
                        </label>
                        <input
                          id="new-category-en"
                          className="form-control"
                          value={newCategoryForm.name_en}
                          onChange={(event) =>
                            setNewCategoryForm((current) => ({
                              ...current,
                              name_en: event.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="col-12 col-md-5">
                        <label className="form-label" htmlFor="new-category-ka">
                          New Category KA
                        </label>
                        <input
                          id="new-category-ka"
                          className="form-control"
                          value={newCategoryForm.name_ka}
                          onChange={(event) =>
                            setNewCategoryForm((current) => ({
                              ...current,
                              name_ka: event.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="col-12 col-md-2 d-grid">
                        <button
                          type="button"
                          className="btn btn-dark"
                          onClick={handleCreateCategory}
                          disabled={creatingCategory}
                        >
                          {creatingCategory ? "Adding..." : "Add"}
                        </button>
                      </div>
                      {categoryError ? (
                        <div className="col-12 text-danger small">{categoryError}</div>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="col-12 col-lg-6">
                <label className="form-label fw-medium" htmlFor="name_en">Name EN</label>
                <input
                  id="name_en"
                  name="name_en"
                  className="form-control"
                  value={form.name_en}
                  onChange={handleFieldChange}
                  maxLength={255}
                  required
                />
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label fw-medium" htmlFor="name_ka">Name KA</label>
                <input
                  id="name_ka"
                  name="name_ka"
                  className="form-control"
                  value={form.name_ka}
                  onChange={handleFieldChange}
                  maxLength={255}
                  required
                />
              </div>

              <div className="col-12 col-lg-9">
                <label className="form-label fw-medium" htmlFor="slug">Slug</label>
                <input
                  id="slug"
                  name="slug"
                  className="form-control"
                  value={form.slug}
                  onChange={handleFieldChange}
                  maxLength={180}
                  required
                />
              </div>
              <div className="col-12 col-lg-3 d-grid align-items-end">
                <button
                  type="button"
                  className="btn btn-outline-dark"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      slug: slugify(current.name_en || current.name_ka),
                    }))
                  }
                >
                  Generate Slug
                </button>
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label fw-medium" htmlFor="description_en">
                  Description EN
                </label>
                <textarea
                  id="description_en"
                  name="description_en"
                  className="form-control"
                  rows="5"
                  value={form.description_en}
                  onChange={handleFieldChange}
                  maxLength={5000}
                />
              </div>

              <div className="col-12 col-lg-6">
                <label className="form-label fw-medium" htmlFor="description_ka">
                  Description KA
                </label>
                <textarea
                  id="description_ka"
                  name="description_ka"
                  className="form-control"
                  rows="5"
                  value={form.description_ka}
                  onChange={handleFieldChange}
                  maxLength={5000}
                />
              </div>

              <div className="col-12 col-md-4">
                <label className="form-label fw-medium" htmlFor="sort_order">
                  Sort Order
                </label>
                <input
                  id="sort_order"
                  name="sort_order"
                  type="number"
                  step="1"
                  className="form-control"
                  value={form.sort_order}
                  onChange={handleFieldChange}
                />
              </div>

              <div className="col-12 col-md-8 d-flex align-items-end pb-2">
                <div className="form-check">
                  <input
                    id="is_active"
                    name="is_active"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.is_active}
                    onChange={handleFieldChange}
                  />
                  <label className="form-check-label" htmlFor="is_active">
                    Product is active
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm">
          <div className="card-header bg-light py-3">
            <h2 className="h6 mb-0 text-dark fw-semibold">SEO</h2>
          </div>
          <div className="card-body p-4">
            <div className="row g-3">
              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="seo_title_en">SEO Title EN</label>
                <input
                  id="seo_title_en"
                  name="seo_title_en"
                  className="form-control"
                  value={form.seo_title_en}
                  onChange={handleFieldChange}
                  maxLength={255}
                />
              </div>
              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="seo_title_ka">SEO Title KA</label>
                <input
                  id="seo_title_ka"
                  name="seo_title_ka"
                  className="form-control"
                  value={form.seo_title_ka}
                  onChange={handleFieldChange}
                  maxLength={255}
                />
              </div>
              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="seo_description_en">
                  SEO Description EN
                </label>
                <textarea
                  id="seo_description_en"
                  name="seo_description_en"
                  className="form-control"
                  rows="3"
                  value={form.seo_description_en}
                  onChange={handleFieldChange}
                  maxLength={500}
                />
              </div>
              <div className="col-12 col-lg-6">
                <label className="form-label" htmlFor="seo_description_ka">
                  SEO Description KA
                </label>
                <textarea
                  id="seo_description_ka"
                  name="seo_description_ka"
                  className="form-control"
                  rows="3"
                  value={form.seo_description_ka}
                  onChange={handleFieldChange}
                  maxLength={500}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card border-0 shadow-sm">
          <div className="card-header bg-light py-3 d-flex justify-content-between align-items-center gap-3">
            <div>
              <h2 className="h6 mb-1 text-dark fw-semibold">Images</h2>
              <p className="small text-secondary mb-0">
                Upload local JPG, PNG, or WEBP files. External image URLs are not supported.
              </p>
            </div>
            <button type="button" className="btn btn-outline-dark btn-sm" onClick={addImageRow}>
              Add Image
            </button>
          </div>

          <div className="card-body p-4 d-grid gap-4">
            {form.images.map((image, index) => {
              const uploadStatus = imageUploadStatus[index];

              return (
                <fieldset key={`image-${index}`} className="border rounded-3 p-3">
                  <legend className="float-none w-auto px-2 h6 mb-3">Image {index + 1}</legend>

                  <div className="row g-3 align-items-end">
                    <div className="col-12 col-lg-4">
                      <label className="form-label" htmlFor={`image-upload-${index}`}>
                        Upload Local Image
                      </label>
                      <input
                        id={`image-upload-${index}`}
                        type="file"
                        className="form-control"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        disabled={Boolean(uploadStatus?.uploading) || saving}
                        onChange={(event) => {
                          handleImageUpload(index, event.target.files?.[0]);
                          event.target.value = "";
                        }}
                      />
                      <p className={getUploadStatusClass(uploadStatus)}>
                        {uploadStatus?.text || "JPG, PNG, WEBP. Maximum 5MB."}
                      </p>
                    </div>

                    <div className="col-12 col-lg-4">
                      <label className="form-label" htmlFor={`image-path-${index}`}>
                        Local Image Path
                      </label>
                      <input
                        id={`image-path-${index}`}
                        className="form-control"
                        value={image.image_url}
                        onChange={(event) =>
                          handleImageChange(index, "image_url", event.target.value)
                        }
                        placeholder="/uploads/products/example.jpg"
                      />
                    </div>

                    <div className="col-12 col-md-6 col-lg-2">
                      <label className="form-label" htmlFor={`image-type-${index}`}>
                        Usage
                      </label>
                      <select
                        id={`image-type-${index}`}
                        className="form-select"
                        value={image.image_type}
                        onChange={(event) =>
                          handleImageChange(index, "image_type", event.target.value)
                        }
                      >
                        <option value="standard">Standard</option>
                        <option value="card_cover">Card Cover</option>
                      </select>
                    </div>

                    <div className="col-12 col-md-6 col-lg-2">
                      <label className="form-label" htmlFor={`image-color-${index}`}>
                        Color
                      </label>
                      <select
                        id={`image-color-${index}`}
                        className="form-select"
                        value={image.color_key}
                        onChange={(event) =>
                          handleImageChange(index, "color_key", event.target.value)
                        }
                      >
                        <option value={ALL_COLORS}>All colors</option>
                        {colorOptions.map((color) => (
                          <option key={color.key} value={color.key}>
                            {color.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-12 col-lg-6">
                      <label className="form-label" htmlFor={`image-alt-en-${index}`}>
                        Alt Text EN
                      </label>
                      <input
                        id={`image-alt-en-${index}`}
                        className="form-control"
                        value={image.alt_text_en}
                        onChange={(event) =>
                          handleImageChange(index, "alt_text_en", event.target.value)
                        }
                        maxLength={255}
                      />
                    </div>

                    <div className="col-12 col-lg-6">
                      <label className="form-label" htmlFor={`image-alt-ka-${index}`}>
                        Alt Text KA
                      </label>
                      <input
                        id={`image-alt-ka-${index}`}
                        className="form-control"
                        value={image.alt_text_ka}
                        onChange={(event) =>
                          handleImageChange(index, "alt_text_ka", event.target.value)
                        }
                        maxLength={255}
                      />
                    </div>

                    <div className="col-12 d-flex flex-wrap justify-content-between align-items-center gap-3">
                      <div className="form-check">
                        <input
                          id={`image-active-${index}`}
                          type="checkbox"
                          className="form-check-input"
                          checked={image.is_active}
                          onChange={(event) =>
                            handleImageChange(index, "is_active", event.target.checked)
                          }
                        />
                        <label className="form-check-label" htmlFor={`image-active-${index}`}>
                          Image is active
                        </label>
                      </div>

                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() => removeImageRow(index)}
                      >
                        Remove
                      </button>
                    </div>

                    {image.image_url.trim() ? (
                      <div className="col-12">
                        <div className="border rounded-3 overflow-hidden" style={{ maxWidth: 150 }}>
                          <SafeImage
                            src={image.image_url.trim()}
                            alt={image.alt_text_en || `Product image ${index + 1}`}
                            className="img-fluid d-block"
                            fallbackText="Preview unavailable"
                            style={{
                              aspectRatio: "4 / 5",
                              objectFit: "cover",
                              width: "100%",
                              background: "#f3f3f3",
                            }}
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </div>

        <div className="card border-0 shadow-sm">
          <div className="card-header bg-light py-3 d-flex justify-content-between align-items-center gap-3">
            <div>
              <h2 className="h6 mb-1 text-dark fw-semibold">Variants</h2>
              <p className="small text-secondary mb-0">
                Every color key must use consistent EN/KA names and hex across sizes.
              </p>
            </div>
            <button type="button" className="btn btn-outline-dark btn-sm" onClick={addVariantRow}>
              Add Variant
            </button>
          </div>

          <div className="card-body p-4 d-grid gap-4">
            {form.variants.map((variant, index) => (
              <fieldset key={variant.id || `variant-${index}`} className="border rounded-3 p-3">
                <legend className="float-none w-auto px-2 h6 mb-3">Variant {index + 1}</legend>

                <div className="row g-3">
                  <div className="col-12 col-md-6 col-xl-3">
                    <label className="form-label" htmlFor={`variant-key-${index}`}>Color Key</label>
                    <div className="input-group">
                      <input
                        id={`variant-key-${index}`}
                        className="form-control"
                        value={variant.color_key}
                        onChange={(event) =>
                          handleVariantChange(index, "color_key", event.target.value)
                        }
                        placeholder="navy"
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() =>
                          handleVariantChange(
                            index,
                            "color_key",
                            normalizeColorKey(variant.color_name_en),
                          )
                        }
                      >
                        Generate
                      </button>
                    </div>
                  </div>

                  <div className="col-12 col-md-6 col-xl-3">
                    <label className="form-label" htmlFor={`variant-name-en-${index}`}>Color EN</label>
                    <input
                      id={`variant-name-en-${index}`}
                      className="form-control"
                      value={variant.color_name_en}
                      onChange={(event) =>
                        handleVariantChange(index, "color_name_en", event.target.value)
                      }
                      placeholder="Navy"
                    />
                  </div>

                  <div className="col-12 col-md-6 col-xl-3">
                    <label className="form-label" htmlFor={`variant-name-ka-${index}`}>Color KA</label>
                    <input
                      id={`variant-name-ka-${index}`}
                      className="form-control"
                      value={variant.color_name_ka}
                      onChange={(event) =>
                        handleVariantChange(index, "color_name_ka", event.target.value)
                      }
                    />
                  </div>

                  <div className="col-12 col-md-6 col-xl-3">
                    <label className="form-label" htmlFor={`variant-hex-${index}`}>Color Hex</label>
                    <input
                      id={`variant-hex-${index}`}
                      className="form-control"
                      value={variant.color_hex}
                      onChange={(event) =>
                        handleVariantChange(index, "color_hex", event.target.value)
                      }
                      placeholder="#1E2A44"
                      maxLength={7}
                    />
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor={`variant-size-${index}`}>Size</label>
                    <input
                      id={`variant-size-${index}`}
                      className="form-control"
                      value={variant.size}
                      onChange={(event) =>
                        handleVariantChange(index, "size", event.target.value)
                      }
                      placeholder="M"
                    />
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor={`variant-price-${index}`}>Price</label>
                    <input
                      id={`variant-price-${index}`}
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      value={variant.price}
                      onChange={(event) =>
                        handleVariantChange(index, "price", event.target.value)
                      }
                    />
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label" htmlFor={`variant-stock-${index}`}>Stock</label>
                    <input
                      id={`variant-stock-${index}`}
                      type="number"
                      min="0"
                      step="1"
                      className="form-control"
                      value={variant.stock_quantity}
                      onChange={(event) =>
                        handleVariantChange(index, "stock_quantity", event.target.value)
                      }
                    />
                  </div>

                  <div className="col-12 d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <div className="form-check">
                      <input
                        id={`variant-active-${index}`}
                        type="checkbox"
                        className="form-check-input"
                        checked={variant.is_active}
                        onChange={(event) =>
                          handleVariantChange(index, "is_active", event.target.checked)
                        }
                      />
                      <label className="form-check-label" htmlFor={`variant-active-${index}`}>
                        Variant is active
                      </label>
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => removeVariantRow(index)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </fieldset>
            ))}
          </div>
        </div>

        <div className="d-flex flex-column flex-sm-row gap-2 justify-content-end">
          <Link to="/admin/products" className="btn btn-outline-secondary">
            Cancel
          </Link>
          <button
            type="submit"
            className="btn btn-dark"
            disabled={saving || isUploadingImages}
          >
            {isUploadingImages
              ? "Uploading Image..."
              : saving
                ? "Saving..."
                : isEditMode
                  ? "Save Changes"
                  : "Create Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
