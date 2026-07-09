import { useEffect, useMemo, useState } from "react";
import { useOutletContext, useParams } from "react-router-dom";
import { fetchProductBySlug } from "../api";
import { formatMoney } from "../utils/currency";
import SafeImage from "../components/SafeImage";
import { useI18n } from "../i18n/I18nProvider";
import styles from "./modules/ProductDetails.module.css";

const GENERAL_KEY = "__GENERAL__";

const COLOR_MAP = {
  black: "#000000",
  white: "#ffffff",
  yellow: "#f2c94c",
  orange: "#f2994a",
  gold: "#c9a227",
  silver: "#c0c0c0",
  red: "#c0392b",
  blue: "#2f80ed",
  green: "#27ae60",
  pink: "#e89ab6",
  brown: "#8b5e3c",
  beige: "#d9c2a3",
  gray: "#9b9b9b",
  grey: "#9b9b9b",
  cream: "#f5f1e8",
  ivory: "#f8f4e8",
  purple: "#8e44ad",
};

const SIZE_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "xxxl"];

function normalizeColorToken(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function getColorHex(colorName) {
  return COLOR_MAP[normalizeColorToken(colorName)] || "#d9d9d9";
}

function parseSwatch(colorValue) {
  if (!colorValue) {
    return { type: "single", colors: ["#d9d9d9"] };
  }

  const parts = String(colorValue)
    .split(/\s*(?:\/|,|&|\+|\band\b)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);

  const uniqueParts = [...new Set(parts)];

  if (uniqueParts.length >= 2) {
    return {
      type: "dual",
      colors: [getColorHex(uniqueParts[0]), getColorHex(uniqueParts[1])],
    };
  }

  return {
    type: "single",
    colors: [getColorHex(uniqueParts[0] || colorValue)],
  };
}

function sortSizes(a, b) {
  const aLabel = String(a.label || "").trim();
  const bLabel = String(b.label || "").trim();

  const aIndex = SIZE_ORDER.indexOf(aLabel.toLowerCase());
  const bIndex = SIZE_ORDER.indexOf(bLabel.toLowerCase());

  if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
  if (aIndex !== -1) return -1;
  if (bIndex !== -1) return 1;

  const aNumber = Number(aLabel);
  const bNumber = Number(bLabel);

  const aIsNumber = !Number.isNaN(aNumber);
  const bIsNumber = !Number.isNaN(bNumber);

  if (aIsNumber && bIsNumber) return aNumber - bNumber;

  return aLabel.localeCompare(bLabel, undefined, { numeric: true });
}

function getAvailabilityState(stock, t) {
  const qty = Number(stock || 0);

  if (qty <= 0) {
    return {
      label: t("productDetails.currentlyUnavailable"),
      tone: "soldOut",
    };
  }

  if (qty <= 5) {
    return {
      label: t("productDetails.limitedAvailability"),
      tone: "limited",
    };
  }

  return {
    label: t("productDetails.inStock"),
    tone: "inStock",
  };
}

function imageColorKey(value) {
  const trimmed = String(value || "").trim();
  return trimmed || GENERAL_KEY;
}

function isCardCoverImage(image) {
  const imageType = String(
    image?.image_type || image?.type || image?.usage || "",
  )
    .trim()
    .toLowerCase();

  return (
    Number(image?.is_cover) === 1 ||
    imageType === "card_cover" ||
    imageType === "card cover" ||
    imageType === "cover"
  );
}

function appendUniqueImages(...groups) {
  const seen = new Set();
  const merged = [];

  groups.flat().forEach((image) => {
    if (!image) return;

    const key =
      image.id ?? `${image.image_url}-${image.color}-${image.sort_order}`;

    if (seen.has(key)) return;

    seen.add(key);
    merged.push(image);
  });

  return merged;
}

function sortImages(images) {
  return [...images].sort((a, b) => {
    const aOrder = Number(a.sort_order ?? 0);
    const bOrder = Number(b.sort_order ?? 0);

    if (aOrder !== bOrder) return aOrder - bOrder;

    return String(a.image_url || "").localeCompare(String(b.image_url || ""));
  });
}

function getLocalizedProductName(product, language) {
  if (!product) return "Product";

  return (
    product[`name_${language}`] ||
    product.name ||
    product.name_en ||
    product.name_ka ||
    "Product"
  );
}

function getLocalizedProductDescription(product, language) {
  if (!product) return "";

  return (
    product[`description_${language}`] ||
    product.description ||
    product.description_en ||
    product.description_ka ||
    ""
  );
}

function getLocalizedCategoryName(product, language) {
  if (!product) return "";

  return (
    product[`category_name_${language}`] ||
    product.category_name ||
    product.category_name_en ||
    product.category_name_ka ||
    ""
  );
}

export default function ProductDetails() {
  const { language, t } = useI18n();

  const { slug } = useParams();
  const outletContext = useOutletContext() || {};
  const { cart = [], addToCart = () => {}, openCart } = outletContext;

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [cartFeedback, setCartFeedback] = useState({
    type: "",
    text: "",
  });

  useEffect(() => {
    let isMounted = true;

    async function loadProduct() {
      try {
        setLoading(true);
        setError("");

        const data = await fetchProductBySlug(slug);

        if (!isMounted) return;

        const safeProduct = {
          ...data,
          variants: Array.isArray(data?.variants) ? data.variants : [],
          images: Array.isArray(data?.images) ? data.images : [],
        };

        setProduct(safeProduct);
        setActiveImageIndex(0);

        const firstAvailableVariant =
          safeProduct.variants.find((variant) => Number(variant.stock) > 0) ||
          null;

        const firstVariant = safeProduct.variants[0] || null;
        const initialVariant = firstAvailableVariant || firstVariant;

        setSelectedColor(initialVariant?.color || "");
        setSelectedSize(initialVariant?.size || "");
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || t("productDetails.failedToLoad"));
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [slug, t]);

  const productName = getLocalizedProductName(product, language);
  const productDescription = getLocalizedProductDescription(product, language);
  const categoryName = getLocalizedCategoryName(product, language);

  const images = useMemo(() => {
    return Array.isArray(product?.images) ? product.images : [];
  }, [product]);

  const standardImagesByColor = useMemo(() => {
    const grouped = {
      [GENERAL_KEY]: [],
    };

    images.forEach((image) => {
      if (isCardCoverImage(image)) return;

      const key = imageColorKey(image.color);

      if (!grouped[key]) {
        grouped[key] = [];
      }

      grouped[key].push(image);
    });

    Object.keys(grouped).forEach((key) => {
      grouped[key] = sortImages(grouped[key]);
    });

    return grouped;
  }, [images]);

  const visibleImages = useMemo(() => {
    const selectedStandard = selectedColor
      ? standardImagesByColor[selectedColor] || []
      : [];

    const generalStandard = standardImagesByColor[GENERAL_KEY] || [];

    if (selectedStandard.length > 0) {
      return appendUniqueImages(selectedStandard, generalStandard);
    }

    if (generalStandard.length > 0) {
      return generalStandard;
    }

    return [];
  }, [selectedColor, standardImagesByColor]);

  useEffect(() => {
    setActiveImageIndex(0);
  }, [selectedColor, slug]);

  useEffect(() => {
    setCartFeedback({
      type: "",
      text: "",
    });
  }, [selectedColor, selectedSize, slug, language]);

  useEffect(() => {
    if (!visibleImages.length) {
      setActiveImageIndex(0);
      return;
    }

    if (activeImageIndex > visibleImages.length - 1) {
      setActiveImageIndex(0);
    }
  }, [visibleImages, activeImageIndex]);

  const hasAnyStock = useMemo(() => {
    if (!product) return false;
    return product.variants.some((variant) => Number(variant.stock) > 0);
  }, [product]);

  const colors = useMemo(() => {
    if (!product) return [];

    const map = new Map();

    product.variants.forEach((variant) => {
      const key = variant.color;
      const existing = map.get(key);

      if (!existing) {
        map.set(key, {
          label: key,
          hasStock: Number(variant.stock) > 0,
        });
      } else if (Number(variant.stock) > 0) {
        existing.hasStock = true;
      }
    });

    return Array.from(map.values());
  }, [product]);

  const sizes = useMemo(() => {
    if (!product || !selectedColor) return [];

    return product.variants
      .filter((variant) => variant.color === selectedColor)
      .map((variant) => ({
        label: variant.size,
        disabled: Number(variant.stock) <= 0,
        variantId: variant.id,
        stock: Number(variant.stock || 0),
        price: Number(variant.price || 0),
        color: variant.color,
      }))
      .sort(sortSizes);
  }, [product, selectedColor]);

  const selectedVariant = useMemo(() => {
    if (!product) return null;

    return (
      product.variants.find(
        (variant) =>
          variant.color === selectedColor && variant.size === selectedSize,
      ) || null
    );
  }, [product, selectedColor, selectedSize]);

  const displayPrice = useMemo(() => {
    if (selectedVariant) return Number(selectedVariant.price || 0);
    if (!product?.variants?.length) return null;
    return Number(product.variants[0].price || 0);
  }, [product, selectedVariant]);

  const availability = useMemo(() => {
    if (!product) return null;

    if (!hasAnyStock) {
      return {
        label: t("productDetails.currentlyUnavailable"),
        tone: "soldOut",
      };
    }

    if (!selectedVariant) {
      return {
        label: t("productDetails.selectYourOptions"),
        tone: "neutral",
      };
    }

    return getAvailabilityState(selectedVariant.stock, t);
  }, [product, hasAnyStock, selectedVariant, t]);

  const detailParagraphs = useMemo(() => {
    if (!productDescription) return [];

    return productDescription
      .split(/\n+/)
      .map((part) => part.trim())
      .filter(Boolean);
  }, [productDescription]);

  const activeImage =
    visibleImages[activeImageIndex] || visibleImages[0] || null;

  const activeImageKey =
    activeImage?.id ||
    activeImage?.image_url ||
    `${selectedColor}-${activeImageIndex}`;

  const canAct = Boolean(
    hasAnyStock &&
    selectedColor &&
    selectedSize &&
    selectedVariant &&
    Number(selectedVariant.stock) > 0,
  );

  const buttonLabel = useMemo(() => {
    if (!hasAnyStock) return t("productDetails.soldOut");
    if (!selectedColor || !selectedSize || !selectedVariant) {
      return t("productDetails.selectOptions");
    }
    if (Number(selectedVariant.stock) <= 0) {
      return t("productDetails.unavailable");
    }
    return t("productDetails.addToBag");
  }, [hasAnyStock, selectedColor, selectedSize, selectedVariant, t]);

  const eyebrow = product?.is_new
    ? t("productDetails.newArrival")
    : categoryName || t("productDetails.selectedPiece");

  const productTitleId = "product-detail-title";
  const productGalleryId = "product-detail-gallery";
  const productMainImageId = "product-detail-main-image";
  const availabilityId = "product-detail-availability";
  const optionHelperId = "product-detail-option-helper";
  const disabledReasonId = "product-detail-disabled-reason";

  const activeImageAlt = activeImage
    ? t("productDetails.imageAlt", {
        name: productName,
        color: selectedColor || "",
        current: activeImageIndex + 1,
        total: visibleImages.length,
      })
    : t("productDetails.imageUnavailable");

  const handleColorSelect = (colorLabel) => {
    const firstAvailableSize =
      product.variants.find(
        (variant) => variant.color === colorLabel && Number(variant.stock) > 0,
      )?.size ||
      product.variants.find((variant) => variant.color === colorLabel)?.size ||
      "";

    setActiveImageIndex(0);
    setSelectedColor(colorLabel);
    setSelectedSize(firstAvailableSize);
  };

  const handleAddToCart = () => {
    if (!selectedColor) {
      setCartFeedback({
        type: "error",
        text: t("productDetails.chooseColorFirst"),
      });
      return;
    }

    if (!selectedSize) {
      setCartFeedback({
        type: "error",
        text: t("productDetails.chooseSizeFirst"),
      });
      return;
    }

    if (!selectedVariant) {
      setCartFeedback({
        type: "error",
        text: t("productDetails.optionUnavailable"),
      });
      return;
    }

    const safeStock = Number(selectedVariant.stock ?? 0);

    if (safeStock <= 0) {
      setCartFeedback({
        type: "error",
        text: t("productDetails.itemUnavailable"),
      });
      return;
    }

    const existingCartItem = cart.find(
      (item) => item.variantId === selectedVariant.id,
    );

    const existingQty = Number(existingCartItem?.quantity ?? 0);

    if (existingQty >= safeStock) {
      setCartFeedback({
        type: "error",
        text: t("productDetails.maxQuantityInBag"),
      });
      return;
    }

    const selectedStandardImages = selectedColor
      ? standardImagesByColor[selectedColor] || []
      : [];

    const generalStandardImages = standardImagesByColor[GENERAL_KEY] || [];

    addToCart({
      productId: product.id,
      variantId: selectedVariant.id,
      name: productName,
      slug: product.slug,
      price: Number(selectedVariant.price ?? 0),
      image:
        activeImage?.image_url ||
        visibleImages[0]?.image_url ||
        selectedStandardImages[0]?.image_url ||
        generalStandardImages[0]?.image_url ||
        "",
      selectedSize: selectedVariant.size,
      selectedColor: selectedVariant.color,
      stock: safeStock,
      quantity: 1,
    });

    setCartFeedback({
      type: "success",
      text: existingCartItem
        ? t("productDetails.quantityUpdated")
        : t("productDetails.addedToBag"),
    });

    if (typeof openCart === "function") {
      openCart();
    }
  };

  const goPrevImage = () => {
    if (visibleImages.length <= 1) return;

    setActiveImageIndex((prev) =>
      prev === 0 ? visibleImages.length - 1 : prev - 1,
    );
  };

  const goNextImage = () => {
    if (visibleImages.length <= 1) return;

    setActiveImageIndex((prev) =>
      prev === visibleImages.length - 1 ? 0 : prev + 1,
    );
  };

  if (loading) {
    return (
      <section className={styles.page}>
        <div className={styles.shell}>
          <div className={styles.statusCard} role="status" aria-live="polite">
            <h1 className={styles.statusTitle}>
              {t("productDetails.loadingTitle")}
            </h1>
            <p className={styles.statusText}>
              {t("productDetails.loadingText")}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className={styles.page}>
        <div className={styles.shell}>
          <div className={styles.statusCard} role="alert">
            <h1 className={styles.statusTitle}>
              {t("productDetails.errorTitle")}
            </h1>
            <p className={styles.statusText}>{error}</p>
          </div>
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className={styles.page}>
        <div className={styles.shell}>
          <div className={styles.statusCard} role="status">
            <h1 className={styles.statusTitle}>
              {t("productDetails.notFoundTitle")}
            </h1>
            <p className={styles.statusText}>
              {t("productDetails.notFoundText")}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.page} aria-labelledby={productTitleId}>
      <div className={styles.shell}>
        <div className={styles.grid}>
          <div className={styles.mediaCol}>
            <section
              id={productGalleryId}
              className={styles.mediaStack}
              aria-label={t("productDetails.imageGallery", {
                name: productName,
              })}
            >
              <div
                className={`${styles.mediaLayout} ${
                  visibleImages.length <= 1 ? styles.mediaLayoutSingle : ""
                }`}
              >
                {visibleImages.length > 1 ? (
                  <div
                    className={styles.thumbRail}
                    role="group"
                    aria-label={t("productDetails.chooseProductImage")}
                  >
                    {visibleImages.map((image, index) => {
                      const isActive = activeImageIndex === index;

                      return (
                        <button
                          key={image.id || `${image.image_url}-${index}`}
                          type="button"
                          onClick={() => setActiveImageIndex(index)}
                          className={`${styles.thumbBtn} ${
                            isActive ? styles.thumbBtnActive : ""
                          }`}
                          aria-label={t("productDetails.viewImage", {
                            current: index + 1,
                            total: visibleImages.length,
                          })}
                          aria-pressed={isActive}
                          aria-current={isActive ? "true" : undefined}
                          aria-controls={productMainImageId}
                        >
                          <SafeImage
                            src={image.image_url || ""}
                            alt={t("productDetails.thumbnailAlt", {
                              name: productName,
                              color: selectedColor || "",
                              number: index + 1,
                            })}
                            className={styles.thumbImage}
                            fallbackClassName={`${styles.thumbImage} ${styles.thumbImageFallback}`}
                            fallbackText={t("productDetails.imageUnavailable")}
                            loading="lazy"
                            draggable={false}
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <div className={styles.mediaMain}>
                  <div
                    id={productMainImageId}
                    className={styles.mediaCard}
                    aria-live="polite"
                  >
                    {activeImage ? (
                      <SafeImage
                        key={activeImageKey}
                        src={activeImage.image_url || ""}
                        alt={activeImageAlt}
                        className={styles.productImage}
                        fallbackClassName={`${styles.productImage} ${styles.mediaFallback}`}
                        fallbackText={t("productDetails.imageUnavailable")}
                        loading="eager"
                        draggable={false}
                      />
                    ) : (
                      <div
                        className={styles.mediaPlaceholder}
                        role="img"
                        aria-label={t("productDetails.noProductImageAvailable")}
                      >
                        <span>{t("productDetails.noImageAvailable")}</span>
                      </div>
                    )}

                    {visibleImages.length > 1 ? (
                      <>
                        <button
                          type="button"
                          className={`${styles.imageArrow} ${styles.imageArrowLeft}`}
                          onClick={goPrevImage}
                          aria-label={t("productDetails.previousImage")}
                          aria-controls={productMainImageId}
                        >
                          <span aria-hidden="true">‹</span>
                        </button>

                        <button
                          type="button"
                          className={`${styles.imageArrow} ${styles.imageArrowRight}`}
                          onClick={goNextImage}
                          aria-label={t("productDetails.nextImage")}
                          aria-controls={productMainImageId}
                        >
                          <span aria-hidden="true">›</span>
                        </button>

                        <div
                          className={styles.mobileImageMeta}
                          aria-live="polite"
                          aria-atomic="true"
                        >
                          <span>
                            {activeImageIndex + 1} / {visibleImages.length}
                          </span>
                        </div>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className={styles.infoCol}>
            <div className={styles.panel}>
              <header className={styles.headerBlock}>
                <p className={styles.eyebrow}>{eyebrow}</p>

                <h1 id={productTitleId} className={styles.title}>
                  {productName}
                </h1>

                {displayPrice !== null ? (
                  <p className={styles.price}>{formatMoney(displayPrice)}</p>
                ) : null}

                {availability ? (
                  <p
                    id={availabilityId}
                    className={`${styles.availability} ${
                      availability.tone === "inStock"
                        ? styles.availabilityInStock
                        : availability.tone === "limited"
                          ? styles.availabilityLimited
                          : availability.tone === "soldOut"
                            ? styles.availabilitySoldOut
                            : styles.availabilityNeutral
                    }`}
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {availability.label}
                  </p>
                ) : null}
              </header>

              <div className={styles.divider} />

              <fieldset className={styles.fieldset}>
                <legend className={styles.legend}>
                  {t("productDetails.color")}
                </legend>

                <div className={styles.colorRow}>
                  {colors.map((color) => {
                    const active = selectedColor === color.label;
                    const swatch = parseSwatch(color.label);
                    const unavailable = !color.hasStock && hasAnyStock;

                    return (
                      <button
                        key={color.label}
                        type="button"
                        onClick={() => handleColorSelect(color.label)}
                        disabled={unavailable}
                        aria-pressed={active}
                        aria-label={
                          unavailable
                            ? t("productDetails.colorUnavailable", {
                                color: color.label,
                              })
                            : active
                              ? t("productDetails.colorSelected", {
                                  color: color.label,
                                })
                              : t("productDetails.selectColor", {
                                  color: color.label,
                                })
                        }
                        className={`${styles.colorBtn} ${
                          active ? styles.colorBtnActive : ""
                        } ${unavailable ? styles.colorBtnDisabled : ""}`}
                      >
                        <span
                          className={styles.colorSwatchWrap}
                          aria-hidden="true"
                        >
                          {swatch.type === "dual" ? (
                            <span className={styles.colorSwatchDual}>
                              <span
                                className={styles.colorSwatchDualDot}
                                style={{ background: swatch.colors[0] }}
                              />
                              <span
                                className={styles.colorSwatchDualDot}
                                style={{ background: swatch.colors[1] }}
                              />
                            </span>
                          ) : (
                            <span
                              className={styles.colorSwatch}
                              style={{ background: swatch.colors[0] }}
                            />
                          )}
                        </span>

                        <span className={styles.colorLabel}>{color.label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className={`${styles.fieldset} ${styles.stackSpace}`}>
                <legend className={styles.legend}>
                  {t("productDetails.size")}
                </legend>

                <div className={styles.sizeGrid}>
                  {sizes.map((sizeOption) => {
                    const active = selectedSize === sizeOption.label;

                    return (
                      <button
                        key={sizeOption.variantId}
                        type="button"
                        disabled={sizeOption.disabled}
                        onClick={() => setSelectedSize(sizeOption.label)}
                        aria-pressed={active}
                        aria-label={
                          sizeOption.disabled
                            ? t("productDetails.sizeUnavailable", {
                                size: sizeOption.label,
                              })
                            : active
                              ? t("productDetails.sizeSelected", {
                                  size: sizeOption.label,
                                })
                              : t("productDetails.selectSize", {
                                  size: sizeOption.label,
                                })
                        }
                        className={`${styles.sizeBtn} ${
                          active ? styles.sizeBtnActive : ""
                        }`}
                      >
                        {sizeOption.label}
                      </button>
                    );
                  })}
                </div>

                <p
                  id={optionHelperId}
                  className={styles.helperText}
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {selectedColor && selectedSize
                    ? t("productDetails.selected", {
                        color: selectedColor,
                        size: selectedSize,
                      })
                    : t("productDetails.choosePreferredOption")}
                </p>
              </fieldset>

              <div className={styles.ctaBlock}>
                <button
                  type="button"
                  disabled={!canAct}
                  className={`${styles.addToCartBtn} ${
                    canAct ? styles.addToCartEnabled : styles.addToCartDisabled
                  }`}
                  onClick={handleAddToCart}
                  aria-describedby={
                    !canAct && hasAnyStock ? disabledReasonId : availabilityId
                  }
                >
                  {buttonLabel}
                </button>

                {!canAct && hasAnyStock ? (
                  <p id={disabledReasonId} className={styles.helperText}>
                    {t("productDetails.chooseAvailableOption")}
                  </p>
                ) : null}

                {cartFeedback.text ? (
                  <p
                    className={`${styles.actionMessage} ${
                      cartFeedback.type === "error"
                        ? styles.actionMessageError
                        : styles.actionMessageSuccess
                    }`}
                    role={cartFeedback.type === "error" ? "alert" : "status"}
                    aria-live={
                      cartFeedback.type === "error" ? "assertive" : "polite"
                    }
                    aria-atomic="true"
                  >
                    {cartFeedback.text}
                  </p>
                ) : null}

                <ul className={styles.serviceNotes}>
                  <li>{t("productDetails.secureCheckout")}</li>
                  <li>{t("productDetails.deliveryDetailsAtCheckout")}</li>
                  <li>{t("productDetails.easyReturns")}</li>
                </ul>
              </div>

              <div className={styles.divider} />

              <section className={styles.detailsSection}>
                <h2 className={styles.sectionLabel}>
                  {t("productDetails.details")}
                </h2>

                {detailParagraphs.length ? (
                  <div className={styles.detailsText}>
                    {detailParagraphs.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>
                ) : (
                  <p className={styles.detailsMuted}>
                    {t("productDetails.detailsSoon")}
                  </p>
                )}
              </section>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
