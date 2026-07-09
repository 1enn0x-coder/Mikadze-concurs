import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import ProductGrid from "../components/ProductGrid.jsx";
import { apiRequest } from "../lib/api.js";
import "./products.css";

const SORT_OPTIONS = [
  { value: "newest", labelKey: "products.sortNewest" },
  { value: "price_asc", labelKey: "products.sortPriceAsc" },
  { value: "price_desc", labelKey: "products.sortPriceDesc" },
  { value: "name_asc", labelKey: "products.sortNameAsc" },
];

const PAGE_COPY = {
  en: {
    title: "ALL PRODUCTS",
    collectionEyebrow: "COLLECTION",
    allProducts: "ALL PRODUCTS",
    productCount: "PRODUCTS",
    sortBy: "SORT BY",
    empty: "No products are available yet.",
    emptyCollection: "No products are available in this collection yet.",
    unavailable: "Products could not be loaded.",
    retry: "TRY AGAIN",
  },
  ka: {
    title: "ყველა პროდუქტი",
    collectionEyebrow: "კოლექცია",
    allProducts: "ყველა პროდუქტი",
    productCount: "პროდუქტი",
    sortBy: "დალაგება",
    empty: "პროდუქტები ჯერ ხელმისაწვდომი არ არის.",
    emptyCollection: "ამ კოლექციაში პროდუქტები ჯერ ხელმისაწვდომი არ არის.",
    unavailable: "პროდუქტების ჩატვირთვა ვერ მოხერხდა.",
    retry: "ხელახლა ცდა",
  },
};

function getLocalizedValue(item, field, language) {
  return (
    item?.[`${field}_${language}`] ||
    item?.[`${field}_en`] ||
    item?.[`${field}_ka`] ||
    ""
  );
}

function ProductsSkeleton() {
  return (
    <div className="sf-products-page__skeleton-grid" aria-hidden="true">
      {Array.from({ length: 8 }, (_, index) => (
        <div className="sf-products-page__skeleton-card" key={index}>
          <div className="sf-products-page__skeleton-media" />
          <div className="sf-products-page__skeleton-info">
            <span />
            <span />
          </div>
        </div>
      ))}
    </div>
  );
}

async function requestProducts(sort, collectionSlug, signal) {
  const params = new URLSearchParams({ sort });

  if (collectionSlug) {
    params.set("collection", collectionSlug);
  }

  const response = await apiRequest(`/products?${params.toString()}`, {
    signal,
  });

  const products = Array.isArray(response?.products) ? response.products : [];
  const responseCount = Number(response?.count);

  return {
    products,
    count: Number.isFinite(responseCount) ? responseCount : products.length,
  };
}

async function requestCollectionMeta(collectionSlug, signal) {
  if (!collectionSlug) {
    return null;
  }

  const response = await apiRequest("/collections", { signal });
  const collections = Array.isArray(response?.collections)
    ? response.collections
    : [];

  const collection =
    collections.find((item) => item?.slug === collectionSlug) || null;

  if (!collection) {
    throw new Error("Collection not found.");
  }

  return collection;
}

async function loadProductsPage(sort, collectionSlug, signal) {
  const [result, collectionMeta] = await Promise.all([
    requestProducts(sort, collectionSlug, signal),
    requestCollectionMeta(collectionSlug, signal),
  ]);

  return { result, collectionMeta };
}

export default function Products() {
  const { language, t } = useI18n();
  const copy = PAGE_COPY[language] || PAGE_COPY.en;
  const [searchParams] = useSearchParams();
  const collectionSlug = String(searchParams.get("collection") || "")
    .trim()
    .toLowerCase();

  const [products, setProducts] = useState([]);
  const [count, setCount] = useState(0);
  const [collection, setCollection] = useState(null);
  const [sort, setSort] = useState("newest");
  const [status, setStatus] = useState("loading");
  const [loadedQueryKey, setLoadedQueryKey] = useState("");
  const queryKey = `${sort}|${collectionSlug}`;
  const effectiveStatus = loadedQueryKey === queryKey ? status : "loading";

  useEffect(() => {
    const controller = new AbortController();

    loadProductsPage(sort, collectionSlug, controller.signal)
      .then(({ result, collectionMeta }) => {
        setProducts(result.products);
        setCount(result.count);
        setCollection(collectionMeta);
        setLoadedQueryKey(queryKey);
        setStatus("success");
      })
      .catch((error) => {
        if (error?.name === "AbortError") {
          return;
        }

        setProducts([]);
        setCount(0);
        setCollection(null);
        setLoadedQueryKey(queryKey);
        setStatus("error");
      });

    return () => controller.abort();
  }, [sort, collectionSlug, queryKey]);

  const handleRetry = async () => {
    setStatus("loading");

    try {
      const { result, collectionMeta } = await loadProductsPage(
        sort,
        collectionSlug,
      );
      setProducts(result.products);
      setCount(result.count);
      setCollection(collectionMeta);
      setLoadedQueryKey(queryKey);
      setStatus("success");
    } catch {
      setProducts([]);
      setCount(0);
      setCollection(null);
      setLoadedQueryKey(queryKey);
      setStatus("error");
    }
  };

  const pageTitle = collection
    ? getLocalizedValue(collection, "name", language) || copy.title
    : copy.title;

  const countText =
    effectiveStatus === "loading" && count === 0
      ? `— ${copy.productCount}`
      : `${count} ${copy.productCount}`;

  return (
    <main
      className="sf-products-page"
      aria-labelledby="all-products-title"
      aria-busy={effectiveStatus === "loading"}
    >
      <div className="sf-container">
        {collection ? (
          <div className="sf-products-page__collection-context">
            <p className="sf-products-page__collection-eyebrow">
              {copy.collectionEyebrow}
            </p>
            <Link className="sf-products-page__clear-collection" to="/products">
              {copy.allProducts} →
            </Link>
          </div>
        ) : null}

        <h1 className="sf-products-page__title" id="all-products-title">
          {pageTitle}
        </h1>

        <div className="sf-products-page__toolbar">
          <p className="sf-products-page__count" aria-live="polite">
            {countText}
          </p>

          <label className="sf-products-page__sort">
            <span className="sf-products-page__sort-label">{copy.sortBy}</span>
            <span className="sf-products-page__select-wrap">
              <select
                className="sf-products-page__select"
                value={sort}
                onChange={(event) => {
                  setStatus("loading");
                  setSort(event.target.value);
                }}
              >
                {SORT_OPTIONS.map((option) => (
                  <option value={option.value} key={option.value}>
                    {t(option.labelKey)}
                  </option>
                ))}
              </select>
              <span className="sf-products-page__chevron" aria-hidden="true">
                ↓
              </span>
            </span>
          </label>
        </div>

        <div className="sf-products-page__divider" />

        <div className="sf-products-page__content">
          {effectiveStatus === "loading" ? <ProductsSkeleton /> : null}

          {effectiveStatus === "success" && products.length > 0 ? (
            <ProductGrid products={products} />
          ) : null}

          {effectiveStatus === "success" && products.length === 0 ? (
            <p className="sf-products-page__message">
              {collection ? copy.emptyCollection : copy.empty}
            </p>
          ) : null}

          {effectiveStatus === "error" ? (
            <div className="sf-products-page__error" role="status">
              <p>{copy.unavailable}</p>
              <button
                className="sf-products-page__retry"
                type="button"
                onClick={handleRetry}
              >
                {copy.retry}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
