import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { apiRequest } from "../lib/api.js";
import { assetUrl } from "../lib/assets.js";
import "./product-details.css";

const CART_STORAGE_KEY = "mikadze-cart";
const GENERAL_IMAGE_KEY = "__GENERAL__";
const SIZE_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "xxxl"];

const COPY = {
  en: {
    color: "COLOR",
    size: "SIZE",
    description: "DESCRIPTION",
    addToCart: "ADD TO CART",
    soldOut: "SOLD OUT",
    selectOptions: "SELECT OPTIONS",
    inStock: "In stock",
    onlyLeft: (count) => `Only ${count} left`,
    outOfStock: "Out of stock",
    loading: "Loading product...",
    unavailable: "This product could not be loaded.",
    retry: "TRY AGAIN",
    added: "Added to cart.",
    quantityUpdated: "Cart quantity updated.",
    storageError: "Could not update the cart.",
    noDescription: "Product description is not available yet.",
    noImage: "No product image available",
  },
  ka: {
    color: "ფერი",
    size: "ზომა",
    description: "აღწერა",
    addToCart: "კალათაში დამატება",
    soldOut: "არ არის მარაგში",
    selectOptions: "აირჩიეთ ვარიანტი",
    inStock: "მარაგშია",
    onlyLeft: (count) => `დარჩენილია მხოლოდ ${count}`,
    outOfStock: "არ არის მარაგში",
    loading: "პროდუქტი იტვირთება...",
    unavailable: "პროდუქტის ჩატვირთვა ვერ მოხერხდა.",
    retry: "ხელახლა ცდა",
    added: "პროდუქტი დაემატა კალათაში.",
    quantityUpdated: "კალათაში რაოდენობა განახლდა.",
    storageError: "კალათის განახლება ვერ მოხერხდა.",
    noDescription: "პროდუქტის აღწერა ჯერ არ არის ხელმისაწვდომი.",
    noImage: "პროდუქტის სურათი არ არის ხელმისაწვდომი",
  },
};

function localizedValue(source, field, language) {
  const primary = `${field}_${language === "ka" ? "ka" : "en"}`;
  const fallback = `${field}_${language === "ka" ? "en" : "ka"}`;

  return source?.[primary] || source?.[fallback] || "";
}

function localizedColorName(color, language) {
  return (
    localizedValue(color, "color_name", language) ||
    color?.color_key ||
    ""
  );
}

function normalizeImageColorKey(value) {
  const key = String(value || "").trim().toLowerCase();
  return !key || key === "all" ? GENERAL_IMAGE_KEY : key;
}

function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "";
  }

  return `₾${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function sortSizes(left, right) {
  const a = String(left || "").trim();
  const b = String(right || "").trim();
  const aIndex = SIZE_ORDER.indexOf(a.toLowerCase());
  const bIndex = SIZE_ORDER.indexOf(b.toLowerCase());

  if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
  if (aIndex !== -1) return -1;
  if (bIndex !== -1) return 1;

  const aNumber = Number(a);
  const bNumber = Number(b);

  if (Number.isFinite(aNumber) && Number.isFinite(bNumber)) {
    return aNumber - bNumber;
  }

  return a.localeCompare(b, undefined, { numeric: true });
}

function uniqueImages(images) {
  const seen = new Set();

  return images.filter((image) => {
    const key = image?.id ?? image?.url;

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function galleryForColor(images, colorKey) {
  const safeImages = Array.isArray(images) ? images : [];
  const normalizedColorKey = String(colorKey || "").trim().toLowerCase();
  const general = safeImages.filter(
    (image) => normalizeImageColorKey(image?.color_key) === GENERAL_IMAGE_KEY,
  );
  const matched = normalizedColorKey
    ? safeImages.filter(
        (image) => normalizeImageColorKey(image?.color_key) === normalizedColorKey,
      )
    : [];

  if (matched.length > 0) {
    return uniqueImages([...matched, ...general]);
  }

  if (general.length > 0) {
    return uniqueImages(general);
  }

  return uniqueImages(safeImages);
}

function firstAvailableSize(variants, colorKey) {
  const colorVariants = variants
    .filter((variant) => variant.color_key === colorKey)
    .sort((left, right) => sortSizes(left.size, right.size));

  return (
    colorVariants.find((variant) => Number(variant.stock_quantity) > 0)?.size ||
    colorVariants[0]?.size ||
    ""
  );
}

function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function addVariantToCart(item) {
  const cart = readCart();
  const existingIndex = cart.findIndex(
    (entry) => Number(entry.variant_id) === Number(item.variant_id),
  );
  let updatedExisting = false;

  if (existingIndex >= 0) {
    const existing = cart[existingIndex];
    const nextQuantity = Math.min(
      Number(existing.quantity || 0) + 1,
      Number(item.stock_quantity || 1),
    );

    cart[existingIndex] = {
      ...existing,
      ...item,
      quantity: nextQuantity,
    };
    updatedExisting = true;
  } else {
    cart.push({ ...item, quantity: 1 });
  }

  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  window.dispatchEvent(new CustomEvent("mikadze:cart-updated", { detail: cart }));

  return updatedExisting;
}

function initialSelection(product) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const colorOptions = Array.isArray(product?.color_options)
    ? product.color_options
    : [];
  const initialColor =
    colorOptions.find(
      (color) =>
        color.color_key === product?.default_color_key && color.is_available,
    )?.color_key ||
    colorOptions.find((color) => color.is_available)?.color_key ||
    colorOptions[0]?.color_key ||
    "";

  return {
    color: initialColor,
    size: firstAvailableSize(variants, initialColor),
  };
}

async function requestProduct(slug, signal) {
  const response = await apiRequest(`/products/${encodeURIComponent(slug)}`, {
    signal,
  });

  return response?.product || null;
}

function ProductDetailsSkeleton() {
  return (
    <div className="sf-product-details__layout" aria-hidden="true">
      <div>
        <div className="sf-product-details__skeleton-stage" />
        <div className="sf-product-details__skeleton-thumbs">
          <span />
          <span />
          <span />
        </div>
      </div>
      <div className="sf-product-details__skeleton-info">
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export default function ProductDetails() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { language } = useI18n();
  const copy = COPY[language] || COPY.en;

  const [requestState, setRequestState] = useState({
    slug: "",
    product: null,
    status: "loading",
  });
  const [selectedColorKey, setSelectedColorKey] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [feedback, setFeedback] = useState("");

  const currentProduct =
    requestState.slug === slug ? requestState.product : null;
  const currentStatus =
    requestState.slug === slug ? requestState.status : "loading";

  useEffect(() => {
    const controller = new AbortController();

    requestProduct(slug, controller.signal)
      .then((product) => {
        const selection = initialSelection(product);

        setRequestState({
          slug,
          product,
          status: product ? "success" : "error",
        });
        setSelectedColorKey(selection.color);
        setSelectedSize(selection.size);
        setActiveImageIndex(0);
        setFeedback("");
      })
      .catch((error) => {
        if (error?.name === "AbortError") {
          return;
        }

        setRequestState({ slug, product: null, status: "error" });
      });

    return () => controller.abort();
  }, [slug]);

  const product = currentProduct;
  const variants = useMemo(
    () => (Array.isArray(product?.variants) ? product.variants : []),
    [product],
  );
  const colorOptions = useMemo(
    () => (Array.isArray(product?.color_options) ? product.color_options : []),
    [product],
  );
  const allSizes = useMemo(
    () =>
      [...new Set(variants.map((variant) => String(variant.size || "").trim()))]
        .filter(Boolean)
        .sort(sortSizes),
    [variants],
  );
  const visibleImages = useMemo(
    () => galleryForColor(product?.images, selectedColorKey),
    [product?.images, selectedColorKey],
  );

  const safeActiveIndex = Math.min(
    activeImageIndex,
    Math.max(visibleImages.length - 1, 0),
  );
  const activeImage = visibleImages[safeActiveIndex] || null;
  const selectedColor =
    colorOptions.find((color) => color.color_key === selectedColorKey) || null;
  const selectedVariant =
    variants.find(
      (variant) =>
        variant.color_key === selectedColorKey && variant.size === selectedSize,
    ) || null;
  const displayPrice =
    selectedVariant?.price ?? selectedColor?.price ?? product?.display_price ?? product?.price;
  const productName = localizedValue(product, "name", language) || "Product";
  const collectionName =
    localizedValue(product, "collection_name", language) ||
    localizedValue(product, "category_name", language);
  const description = localizedValue(product, "description", language);
  const selectedColorName = localizedColorName(selectedColor, language);
  const selectedStock = Number(
    selectedVariant?.stock_quantity ?? selectedColor?.stock_quantity ?? product?.total_stock ?? 0,
  );
  const canAddToCart = Boolean(
    selectedVariant && Number(selectedVariant.stock_quantity) > 0,
  );

  const stockText =
    selectedStock <= 0
      ? copy.outOfStock
      : selectedStock <= 5
        ? copy.onlyLeft(selectedStock)
        : copy.inStock;

  const addButtonLabel = product?.is_sold_out
    ? copy.soldOut
    : canAddToCart
      ? copy.addToCart
      : copy.selectOptions;

  const handleRetry = async () => {
    setRequestState({ slug, product: null, status: "loading" });

    try {
      const product = await requestProduct(slug);
      const selection = initialSelection(product);

      setRequestState({
        slug,
        product,
        status: product ? "success" : "error",
      });
      setSelectedColorKey(selection.color);
      setSelectedSize(selection.size);
      setActiveImageIndex(0);
      setFeedback("");
    } catch {
      setRequestState({ slug, product: null, status: "error" });
    }
  };

  const handleColorSelect = (colorKey) => {
    const currentSizeVariant = variants.find(
      (variant) =>
        variant.color_key === colorKey &&
        variant.size === selectedSize &&
        Number(variant.stock_quantity) > 0,
    );
    const nextSize = currentSizeVariant
      ? selectedSize
      : firstAvailableSize(variants, colorKey);

    setSelectedColorKey(colorKey);
    setSelectedSize(nextSize);
    setActiveImageIndex(0);
    setFeedback("");
  };

  const handleSizeSelect = (size) => {
    setSelectedSize(size);
    setFeedback("");
  };

  const handleAddToCart = () => {
    if (!product || !selectedVariant || Number(selectedVariant.stock_quantity) <= 0) {
      return;
    }

    try {
      addVariantToCart({
        variant_id: Number(selectedVariant.id),
        product_id: Number(product.id),
        slug: product.slug,
        name_en: product.name_en || "",
        name_ka: product.name_ka || "",
        color_key: selectedVariant.color_key,
        color_name_en: selectedVariant.color_name_en || "",
        color_name_ka: selectedVariant.color_name_ka || "",
        color_hex: selectedVariant.color_hex || "",
        size: selectedVariant.size,
        price: Number(selectedVariant.price || 0),
        stock_quantity: Number(selectedVariant.stock_quantity || 0),
        image_url: activeImage?.url || visibleImages[0]?.url || "",
      });

      navigate("/cart");
    } catch {
      setFeedback(copy.storageError);
    }
  };

  return (
    <main className="sf-product-details" aria-busy={currentStatus === "loading"}>
      <div className="sf-container">
        {currentStatus === "loading" ? <ProductDetailsSkeleton /> : null}

        {currentStatus === "error" ? (
          <div className="sf-product-details__status" role="status">
            <p>{copy.unavailable}</p>
            <button type="button" onClick={handleRetry}>
              {copy.retry}
            </button>
          </div>
        ) : null}

        {currentStatus === "success" && product ? (
          <div className="sf-product-details__layout">
            <section
              className="sf-product-details__media"
              aria-label={`${productName} gallery`}
            >
              <div className="sf-product-details__stage">
                {activeImage?.url ? (
                  <img
                    className="sf-product-details__main-image"
                    src={assetUrl(activeImage.url)}
                    alt={
                      localizedValue(activeImage, "alt_text", language) ||
                      `${productName}${selectedColorName ? ` — ${selectedColorName}` : ""}`
                    }
                  />
                ) : (
                  <span className="sf-product-details__image-fallback">
                    {copy.noImage}
                  </span>
                )}
              </div>

              {visibleImages.length > 1 ? (
                <div
                  className="sf-product-details__thumbs"
                  aria-label={`${productName} thumbnails`}
                >
                  {visibleImages.map((image, index) => {
                    const isActive = index === safeActiveIndex;

                    return (
                      <button
                        className={`sf-product-details__thumb${
                          isActive ? " is-active" : ""
                        }`}
                        type="button"
                        key={image.id ?? `${image.url}-${index}`}
                        aria-label={`View image ${index + 1}`}
                        aria-pressed={isActive}
                        onClick={() => setActiveImageIndex(index)}
                      >
                        <img
                          src={assetUrl(image.url)}
                          alt=""
                          loading="lazy"
                        />
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </section>

            <section className="sf-product-details__info" aria-labelledby="product-title">
              {collectionName ? (
                <p className="sf-product-details__eyebrow">{collectionName}</p>
              ) : null}

              <h1 className="sf-product-details__title" id="product-title">
                {productName}
              </h1>

              {formatPrice(displayPrice) ? (
                <p className="sf-product-details__price">
                  {formatPrice(displayPrice)}
                </p>
              ) : null}

              <div className="sf-product-details__divider" />

              {colorOptions.length > 0 ? (
                <div className="sf-product-details__option-group">
                  <div className="sf-product-details__option-heading">
                    <span>{copy.color}</span>
                    {selectedColorName ? <small>{selectedColorName}</small> : null}
                  </div>

                  <div className="sf-product-details__colors">
                    {colorOptions.map((color) => {
                      const isActive = color.color_key === selectedColorKey;
                      const colorName = localizedColorName(color, language);

                      return (
                        <button
                          className={`sf-product-details__color${
                            isActive ? " is-active" : ""
                          }`}
                          type="button"
                          key={color.color_key}
                          style={{ "--product-color": color.color_hex || "#d9d9d9" }}
                          aria-label={`${copy.color}: ${colorName}`}
                          aria-pressed={isActive}
                          title={colorName}
                          onClick={() => handleColorSelect(color.color_key)}
                        />
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {allSizes.length > 0 ? (
                <div className="sf-product-details__option-group sf-product-details__option-group--size">
                  <div className="sf-product-details__option-heading">
                    <span>{copy.size}</span>
                    {selectedSize ? <small>{selectedSize}</small> : null}
                  </div>

                  <div className="sf-product-details__sizes">
                    {allSizes.map((size) => {
                      const variant = variants.find(
                        (candidate) =>
                          candidate.color_key === selectedColorKey &&
                          candidate.size === size,
                      );
                      const disabled = !variant || Number(variant.stock_quantity) <= 0;
                      const isActive = selectedSize === size;

                      return (
                        <button
                          className={`sf-product-details__size${
                            isActive ? " is-active" : ""
                          }`}
                          type="button"
                          key={size}
                          disabled={disabled}
                          aria-pressed={isActive}
                          onClick={() => handleSizeSelect(size)}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <p
                className={`sf-product-details__stock${
                  selectedStock <= 0 ? " is-sold-out" : ""
                }`}
              >
                {stockText}
              </p>

              <button
                className="sf-product-details__add"
                type="button"
                disabled={!canAddToCart}
                onClick={handleAddToCart}
              >
                {addButtonLabel}
              </button>

              <p className="sf-product-details__feedback" aria-live="polite">
                {feedback}
              </p>

              <div className="sf-product-details__description">
                <h2>{copy.description}</h2>
                <p>{description || copy.noDescription}</p>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}
