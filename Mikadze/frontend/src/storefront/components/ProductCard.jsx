import { useState } from "react";
import { Link } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { assetUrl } from "../lib/assets.js";
import "./product-card.css";

const MAX_VISIBLE_SWATCHES = 4;

function getProductName(product, language) {
  return (
    product?.[`name_${language}`] ||
    product?.name_en ||
    product?.name_ka ||
    "Product"
  );
}

function getColorName(color, language) {
  return (
    color?.[`color_name_${language}`] ||
    color?.color_name_en ||
    color?.color_name_ka ||
    color?.color_key ||
    "Color"
  );
}

function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "";
  }

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return `₾${formatted}`;
}

function getSwatches(product) {
  if (!Array.isArray(product?.color_options)) {
    return [];
  }

  return product.color_options
    .filter((option) => option?.color_key && option?.color_hex)
    .slice(0, MAX_VISIBLE_SWATCHES);
}

export default function ProductCard({ product, imageLoading = "lazy" }) {
  const { language } = useI18n();
  const [selectedColorKey, setSelectedColorKey] = useState(null);

  if (!product?.slug) {
    return null;
  }

  const name = getProductName(product, language);
  const swatches = getSwatches(product);

  const selectedSwatch =
    swatches.find((swatch) => swatch.color_key === selectedColorKey) || null;

  const selectedPreview = selectedColorKey
    ? product?.color_previews?.[selectedColorKey]
    : "";

  /*
   * Default:
   *   product.main_image
   *
   * After swatch click:
   *   product.color_previews[color_key]
   */
  const imageSrc = assetUrl(selectedPreview || product.main_image);

  const price = formatPrice(product.display_price ?? product.price);

  const imageAlt = selectedSwatch
    ? `${name} — ${getColorName(selectedSwatch, language)}`
    : name;

  function handleSwatchClick(colorKey) {
    /*
     * Only one color can be active at a time.
     *
     * Clicking the already-active swatch again:
     * returns to the default card cover.
     */
    setSelectedColorKey((currentColorKey) =>
      currentColorKey === colorKey ? null : colorKey,
    );
  }

  return (
    <article className="sf-product-card">
      <Link
        className="sf-product-card__media-link"
        to={`/products/${product.slug}`}
        aria-label={name}
      >
        <div className="sf-product-card__media">
          {imageSrc ? (
            <img
              className="sf-product-card__image"
              src={imageSrc}
              alt={imageAlt}
              loading={imageLoading}
            />
          ) : (
            <span
              className="sf-product-card__image-fallback"
              aria-hidden="true"
            />
          )}
        </div>
      </Link>

      <div className="sf-product-card__info">
        <Link
          className="sf-product-card__details-link"
          to={`/products/${product.slug}`}
        >
          <h3 className="sf-product-card__name">{name}</h3>

          {price ? <p className="sf-product-card__price">{price}</p> : null}
        </Link>

        {swatches.length > 0 ? (
          <div
            className="sf-product-card__swatches"
            aria-label={`Preview ${name} colors`}
          >
            {swatches.map((swatch) => {
              const isActive = selectedColorKey === swatch.color_key;
              const colorName = getColorName(swatch, language);

              return (
                <button
                  key={swatch.color_key}
                  type="button"
                  className={`sf-product-card__swatch${
                    isActive ? " is-active" : ""
                  }`}
                  style={{ "--swatch-color": swatch.color_hex }}
                  aria-label={`Preview ${colorName}`}
                  aria-pressed={isActive}
                  title={colorName}
                  onClick={() => handleSwatchClick(swatch.color_key)}
                />
              );
            })}
          </div>
        ) : null}
      </div>
    </article>
  );
}
