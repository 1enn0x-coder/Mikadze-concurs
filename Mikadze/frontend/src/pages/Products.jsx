import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchCategories, fetchProductColors, fetchProducts } from "../api";
import { formatMoney } from "../utils/currency";
import SafeImage from "../components/SafeImage";
import { useI18n } from "../i18n/I18nProvider";
import "./modules/Products.css";

const SORT_OPTIONS = [
  { value: "newest", labelKey: "products.sortNewest" },
  { value: "price_asc", labelKey: "products.sortPriceAsc" },
  { value: "price_desc", labelKey: "products.sortPriceDesc" },
  { value: "name_asc", labelKey: "products.sortNameAsc" },
];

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

const FILTER_DRAWER_ID = "products-filter-drawer";
const FILTER_DRAWER_TITLE_ID = "products-filter-drawer-title";

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function getFocusableElements(container) {
  if (!container) return [];

  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      element instanceof HTMLElement &&
      element.offsetParent !== null &&
      element.getAttribute("aria-hidden") !== "true",
  );
}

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

function getLocalizedName(item, language, fallback = "") {
  if (!item) return fallback;

  return (
    item[`name_${language}`] ||
    item.name ||
    item.name_en ||
    item.name_ka ||
    fallback
  );
}

function SwatchSelector({
  colors,
  activeVisualColor,
  onSelect,
  productName,
  t,
}) {
  if (!colors?.length) return null;

  return (
    <div
      className="product-swatch-row"
      role="group"
      aria-label={t("products.previewColorsFor", { name: productName })}
    >
      {colors.slice(0, 4).map((colorValue, index) => {
        const swatch = parseSwatch(colorValue);
        const active = activeVisualColor === colorValue;

        return (
          <button
            key={`${colorValue}-${index}`}
            type="button"
            className={`product-swatch-button ${active ? "is-active" : ""}`}
            onClick={(event) => {
              onSelect(colorValue);

              if (event.detail > 0) {
                event.currentTarget.blur();
              }
            }}
            aria-label={
              active
                ? t("products.currentlyPreviewing", {
                    name: productName,
                    color: colorValue,
                  })
                : t("products.previewIn", {
                    name: productName,
                    color: colorValue,
                  })
            }
            title={colorValue}
          >
            {swatch.type === "dual" ? (
              <span className="product-swatch-dual" aria-hidden="true">
                <span
                  className="product-swatch-dual-dot"
                  style={{ background: swatch.colors[0] }}
                />
                <span
                  className="product-swatch-dual-dot"
                  style={{ background: swatch.colors[1] }}
                />
              </span>
            ) : (
              <span
                className="product-swatch"
                style={{ background: swatch.colors[0] }}
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}

      {colors.length > 4 ? (
        <span
          className="product-swatch-count"
          aria-label={t("products.moreColorsAvailable", {
            count: colors.length - 4,
          })}
          title={t("products.moreColorsAvailable", {
            count: colors.length - 4,
          })}
        >
          +{colors.length - 4}
        </span>
      ) : null}
    </div>
  );
}

function FilterDrawer({
  isOpen,
  onClose,
  colors,
  activeFilters,
  onApply,
  onClear,
  returnFocusRef,
  t,
}) {
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previouslyFocusedElementRef = useRef(null);

  const [draftColor, setDraftColor] = useState(activeFilters.color || "");

  useEffect(() => {
    if (isOpen) {
      setDraftColor(activeFilters.color || "");
    }
  }, [isOpen, activeFilters.color]);

  const closeDrawer = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    previouslyFocusedElementRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const animationFrameId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDrawer();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = getFocusableElements(panelRef.current);

      if (focusableElements.length === 0) {
        event.preventDefault();
        panelRef.current?.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
        return;
      }

      if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);

      window.requestAnimationFrame(() => {
        const preferredReturnTarget =
          returnFocusRef?.current || previouslyFocusedElementRef.current;

        if (
          preferredReturnTarget instanceof HTMLElement &&
          preferredReturnTarget.isConnected
        ) {
          preferredReturnTarget.focus();
        }
      });
    };
  }, [isOpen, closeDrawer, returnFocusRef]);

  if (!isOpen) return null;

  return (
    <div className="products-drawer">
      <button
        type="button"
        className="products-drawer-overlay"
        onClick={closeDrawer}
        aria-label={t("products.closeFilters")}
        tabIndex={-1}
      />

      <div
        id={FILTER_DRAWER_ID}
        ref={panelRef}
        className="products-drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={FILTER_DRAWER_TITLE_ID}
        tabIndex={-1}
      >
        <div className="products-drawer-header">
          <h2 id={FILTER_DRAWER_TITLE_ID}>{t("products.filterDrawerTitle")}</h2>

          <button
            ref={closeButtonRef}
            type="button"
            className="products-drawer-close"
            onClick={closeDrawer}
            aria-label={t("products.closeFilters")}
          >
            ×
          </button>
        </div>

        <div className="products-drawer-body">
          <section
            className="products-drawer-group"
            aria-labelledby="filter-color-title"
          >
            <h3 id="filter-color-title" className="products-drawer-group-title">
              {t("products.color")}
            </h3>

            <div className="products-drawer-options">
              <button
                type="button"
                className={`products-drawer-option ${
                  draftColor === "" ? "is-active" : ""
                }`}
                onClick={() => setDraftColor("")}
                aria-pressed={draftColor === ""}
              >
                {t("products.all")}
              </button>

              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`products-drawer-option ${
                    draftColor === color ? "is-active" : ""
                  }`}
                  onClick={() => setDraftColor(color)}
                  aria-pressed={draftColor === color}
                >
                  {color}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="products-drawer-footer">
          <button
            type="button"
            className="products-drawer-clear"
            onClick={() => {
              setDraftColor("");
              onClear();
            }}
          >
            {t("products.clearAll")}
          </button>

          <button
            type="button"
            className="products-drawer-apply"
            onClick={() => {
              onApply({ color: draftColor });
              closeDrawer();
            }}
          >
            {t("products.apply")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Products() {
  const { language, t } = useI18n();

  const [searchParams, setSearchParams] = useSearchParams();
  const filterButtonRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [colors, setColors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(
    searchParams.get("search") || "",
  );
  const [cardSelections, setCardSelections] = useState({});
  const [activePreview, setActivePreview] = useState({
    productId: null,
    color: "",
  });

  const activeFilters = useMemo(
    () => ({
      search: searchParams.get("search") || "",
      category: searchParams.get("category") || "",
      color: searchParams.get("color") || "",
      sort: searchParams.get("sort") || "newest",
    }),
    [searchParams],
  );

  const activeCategory =
    categories.find((category) => category.slug === activeFilters.category) ||
    null;

  const activeCategoryName = activeCategory
    ? getLocalizedName(activeCategory, language, activeFilters.category)
    : "";

  const currentSortOption = SORT_OPTIONS.find(
    (option) => option.value === activeFilters.sort,
  );

  const currentSortLabel = currentSortOption
    ? t(currentSortOption.labelKey)
    : activeFilters.sort;

  useEffect(() => {
    setMobileSearch(activeFilters.search);
  }, [activeFilters.search]);

  useEffect(() => {
    async function loadMeta() {
      try {
        const [categoryRows, colorRows] = await Promise.all([
          fetchCategories(),
          fetchProductColors(),
        ]);

        setCategories(Array.isArray(categoryRows) ? categoryRows : []);
        setColors(Array.isArray(colorRows) ? colorRows : []);
      } catch (err) {
        console.error("Failed to load collection meta:", err);
      }
    }

    loadMeta();
  }, []);

  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const rows = await fetchProducts(activeFilters);
        setProducts(Array.isArray(rows) ? rows : []);
        setCardSelections({});
        setActivePreview({
          productId: null,
          color: "",
        });
      } catch (err) {
        console.error("Fetch products error:", err);
        setError(err.message || t("products.errorPrefix"));
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, [activeFilters, t]);

  const updateParams = (updates) => {
    const nextParams = new URLSearchParams(searchParams);

    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        nextParams.set(key, value);
      } else {
        nextParams.delete(key);
      }
    });

    setSearchParams(nextParams);
  };

  const clearAll = () => {
    setSearchParams({});
  };

  const removeFilter = (key) => {
    if (key === "sort") {
      updateParams({ sort: "" });
      return;
    }

    updateParams({ [key]: "" });
  };

  const handleMobileSearchSubmit = (event) => {
    event.preventDefault();
    updateParams({ search: mobileSearch.trim() });
  };

  const hasActiveFilters =
    !!activeFilters.search ||
    !!activeFilters.category ||
    !!activeFilters.color ||
    activeFilters.sort !== "newest";

  const itemText =
    products.length === 1
      ? t("products.itemSingular")
      : t("products.itemPlural");

  return (
    <div className="products-page">
      <div className="container-fluid products-container">
        <div className="products-header">
          <div>
            <p className="products-kicker">{t("products.kicker")}</p>

            <h1 className="products-title">
              {activeCategoryName || t("products.shopAll")}
            </h1>
          </div>

          <div className="products-count" aria-live="polite">
            {products.length} {itemText}
          </div>
        </div>

        <div className="products-mobile-search-row">
          <form
            className="products-mobile-search-form"
            onSubmit={handleMobileSearchSubmit}
            role="search"
            aria-label={t("products.searchInCollection")}
          >
            <i
              className="bi bi-search products-mobile-search-icon"
              aria-hidden="true"
            />

            <input
              type="search"
              className="products-mobile-search-input"
              placeholder={t("products.searchInCollection")}
              value={mobileSearch}
              onChange={(event) => setMobileSearch(event.target.value)}
              aria-label={t("products.searchInCollection")}
              autoComplete="off"
            />
          </form>
        </div>

        <div className="products-toolbar">
          <div className="products-toolbar-left">
            <button
              ref={filterButtonRef}
              type="button"
              className="toolbar-link"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-controls={FILTER_DRAWER_ID}
            >
              {t("products.filter")}
            </button>
          </div>

          <div className="products-toolbar-right">
            <label htmlFor="sort-select" className="toolbar-label">
              {t("products.sort")}
            </label>

            <select
              id="sort-select"
              className="toolbar-select"
              value={activeFilters.sort}
              onChange={(event) => updateParams({ sort: event.target.value })}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters ? (
          <div
            className="products-active-filters"
            aria-label={t("products.activeFilters")}
          >
            {activeFilters.category ? (
              <button
                type="button"
                className="products-filter-chip"
                onClick={() => removeFilter("category")}
                aria-label={t("products.removeCategoryFilter", {
                  value: activeCategoryName || activeFilters.category,
                })}
              >
                {activeCategoryName || activeFilters.category} ×
              </button>
            ) : null}

            {activeFilters.color ? (
              <button
                type="button"
                className="products-filter-chip"
                onClick={() => removeFilter("color")}
                aria-label={t("products.removeColorFilter", {
                  value: activeFilters.color,
                })}
              >
                {activeFilters.color} ×
              </button>
            ) : null}

            {activeFilters.search ? (
              <button
                type="button"
                className="products-filter-chip"
                onClick={() => removeFilter("search")}
                aria-label={t("products.removeSearchFilter", {
                  value: activeFilters.search,
                })}
              >
                “{activeFilters.search}” ×
              </button>
            ) : null}

            {activeFilters.sort !== "newest" ? (
              <button
                type="button"
                className="products-filter-chip"
                onClick={() => removeFilter("sort")}
                aria-label={t("products.removeSortFilter", {
                  value: currentSortLabel,
                })}
              >
                {currentSortLabel} ×
              </button>
            ) : null}

            <button
              type="button"
              className="products-clear-filters"
              onClick={clearAll}
            >
              {t("products.clearAll")}
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="products-loading" role="status" aria-live="polite">
            {t("products.loadingCollection")}
          </div>
        ) : error ? (
          <div className="products-error" role="alert">
            {t("products.errorPrefix")}: {error}
          </div>
        ) : products.length === 0 ? (
          <div className="products-empty">
            <h2 className="products-empty-title">{t("products.emptyTitle")}</h2>

            <p className="products-empty-text">{t("products.emptyText")}</p>

            <button
              type="button"
              className="products-empty-button"
              onClick={clearAll}
            >
              {t("products.resetFilters")}
            </button>
          </div>
        ) : (
          <section
            className="products-grid"
            aria-label={t("products.productList")}
          >
            {products.map((product) => {
              const isSoldOut = Number(product.total_stock) <= 0;
              const selectedColor = cardSelections[product.id] || "";
              const cardImage = selectedColor
                ? product.color_previews?.[selectedColor] || product.main_image
                : product.main_image;

              const productName = getLocalizedName(
                product,
                language,
                "Product",
              );
              const productTitleId = `product-card-title-${product.id}`;
              const productDetailsUrl = `/product-details/${product.slug}`;

              return (
                <article
                  key={product.id}
                  className="product-card"
                  aria-labelledby={productTitleId}
                >
                  <Link
                    to={productDetailsUrl}
                    className="product-card-image-link"
                    aria-label={t("products.viewProduct", {
                      name: productName,
                    })}
                    tabIndex={-1}
                  >
                    <div className="product-card-image-wrap">
                      {isSoldOut ? (
                        <span className="product-card-badge product-card-badge--right">
                          {t("products.soldOut")}
                        </span>
                      ) : null}

                      <SafeImage
                        src={cardImage}
                        alt=""
                        className="product-card-image"
                        fallbackClassName="product-card-image product-card-image-fallback"
                        fallbackText={t("products.imageUnavailable")}
                        loading="lazy"
                      />
                    </div>
                  </Link>

                  <div className="product-card-body">
                    <Link
                      to={productDetailsUrl}
                      className="product-card-titleLink"
                    >
                      <h2 id={productTitleId} className="product-card-title">
                        {productName}
                      </h2>
                    </Link>

                    <p className="product-card-price">
                      {formatMoney(product.price)}
                    </p>

                    <SwatchSelector
                      colors={product.colors}
                      activeVisualColor={
                        activePreview.productId === product.id
                          ? activePreview.color
                          : ""
                      }
                      productName={productName}
                      t={t}
                      onSelect={(color) => {
                        setCardSelections((prev) => ({
                          ...prev,
                          [product.id]: color,
                        }));

                        setActivePreview({
                          productId: product.id,
                          color,
                        });
                      }}
                    />
                  </div>
                </article>
              );
            })}
          </section>
        )}

        <FilterDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          colors={colors}
          activeFilters={activeFilters}
          onApply={(values) => updateParams(values)}
          onClear={clearAll}
          returnFocusRef={filterButtonRef}
          t={t}
        />
      </div>
    </div>
  );
}
