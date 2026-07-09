import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { apiRequest } from "../lib/api.js";
import { assetUrl } from "../lib/assets.js";
import "./collections.css";

const PREVIEW_LIMIT = 3;

const PAGE_COPY = {
  en: {
    eyebrow: "MIKADZE",
    title: "COLLECTIONS",
    countSingular: "PIECE",
    countPlural: "PIECES",
    viewCollection: "VIEW COLLECTION",
    empty: "No collections are available yet.",
    unavailable: "Collections could not be loaded.",
    retry: "TRY AGAIN",
  },
  ka: {
    eyebrow: "MIKADZE",
    title: "კოლექციები",
    countSingular: "ნივთი",
    countPlural: "ნივთი",
    viewCollection: "კოლექციის ნახვა",
    empty: "კოლექციები ჯერ ხელმისაწვდომი არ არის.",
    unavailable: "კოლექციების ჩატვირთვა ვერ მოხერხდა.",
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

async function requestCollectionPreviews(collectionSlug, signal) {
  const params = new URLSearchParams({
    collection: collectionSlug,
    sort: "newest",
  });

  const response = await apiRequest(`/products?${params.toString()}`, {
    signal,
  });

  const products = Array.isArray(response?.products) ? response.products : [];

  return products
    .filter((product) => product?.main_image)
    .slice(0, PREVIEW_LIMIT);
}

async function loadCollectionsWithPreviews(signal) {
  const response = await apiRequest("/collections", { signal });
  const collections = Array.isArray(response?.collections)
    ? response.collections
    : [];

  const previewResults = await Promise.allSettled(
    collections.map((collection) =>
      requestCollectionPreviews(collection.slug, signal),
    ),
  );

  if (signal?.aborted) {
    throw new DOMException("Request aborted", "AbortError");
  }

  return collections.map((collection, index) => ({
    ...collection,
    previewProducts:
      previewResults[index]?.status === "fulfilled"
        ? previewResults[index].value
        : [],
  }));
}

function CollectionRowsSkeleton() {
  return (
    <div className="sf-collections-index" aria-hidden="true">
      {Array.from({ length: 3 }, (_, rowIndex) => (
        <div
          className="sf-collection-row sf-collection-row--skeleton"
          key={rowIndex}
        >
          <div className="sf-collection-row__skeleton-copy">
            <span className="sf-collection-row__skeleton-line sf-collection-row__skeleton-line--meta" />
            <span className="sf-collection-row__skeleton-line sf-collection-row__skeleton-line--title" />
            <span className="sf-collection-row__skeleton-line sf-collection-row__skeleton-line--body" />
          </div>

          <div className="sf-collection-row__previews">
            {Array.from({ length: PREVIEW_LIMIT }, (_, imageIndex) => (
              <span
                className="sf-collection-row__preview sf-collection-row__preview--skeleton"
                key={imageIndex}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CollectionPreview({ product, eager = false }) {
  const [failed, setFailed] = useState(false);
  const imageSrc = failed ? "" : assetUrl(product?.main_image || "");

  return (
    <span className="sf-collection-row__preview">
      {imageSrc ? (
        <img
          className="sf-collection-row__preview-image"
          src={imageSrc}
          alt=""
          loading={eager ? "eager" : "lazy"}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="sf-collection-row__preview-fallback" aria-hidden="true">
          M
        </span>
      )}
    </span>
  );
}

function CollectionRow({ collection, index, language, copy }) {
  const name = getLocalizedValue(collection, "name", language) || collection.slug;
  const description = getLocalizedValue(
    collection,
    "short_description",
    language,
  );
  const productCount = Number(collection?.product_count || 0);
  const previews = Array.isArray(collection?.previewProducts)
    ? collection.previewProducts
    : [];
  const href = `/products?collection=${encodeURIComponent(collection.slug)}`;

  return (
    <article className="sf-collection-row">
      <Link
        className="sf-collection-row__link"
        to={href}
        aria-label={`${copy.viewCollection}: ${name}`}
      >
        <div className="sf-collection-row__copy">
          <div className="sf-collection-row__meta">
            <span className="sf-collection-row__number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="sf-collection-row__count">
              {productCount}{" "}
              {productCount === 1 ? copy.countSingular : copy.countPlural}
            </span>
          </div>

          <h2 className="sf-collection-row__title">{name}</h2>

          {description ? (
            <p className="sf-collection-row__description">{description}</p>
          ) : null}

          <span className="sf-collection-row__cta">
            <span>{copy.viewCollection}</span>
            <span className="sf-collection-row__arrow" aria-hidden="true">
              →
            </span>
          </span>
        </div>

        <div className="sf-collection-row__visuals">
          {previews.length > 0 ? (
            <div className="sf-collection-row__previews" aria-hidden="true">
              {previews.map((product, previewIndex) => (
                <CollectionPreview
                  key={product.id ?? `${collection.slug}-${previewIndex}`}
                  product={product}
                  eager={index === 0}
                />
              ))}
            </div>
          ) : (
            <div className="sf-collection-row__wordmark" aria-hidden="true">
              MIKADZE
            </div>
          )}

          <span className="sf-collection-row__edge-arrow" aria-hidden="true">
            →
          </span>
        </div>
      </Link>
    </article>
  );
}

export default function Collections() {
  const { language } = useI18n();
  const copy = PAGE_COPY[language] || PAGE_COPY.en;
  const [collections, setCollections] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    loadCollectionsWithPreviews(controller.signal)
      .then((items) => {
        setCollections(items);
        setStatus("success");
      })
      .catch((error) => {
        if (error?.name === "AbortError") {
          return;
        }

        setCollections([]);
        setStatus("error");
      });

    return () => controller.abort();
  }, []);

  const handleRetry = async () => {
    setStatus("loading");

    try {
      const items = await loadCollectionsWithPreviews();
      setCollections(items);
      setStatus("success");
    } catch {
      setCollections([]);
      setStatus("error");
    }
  };

  return (
    <main
      className="sf-collections-page"
      aria-labelledby="collections-page-title"
      aria-busy={status === "loading"}
    >
      <div className="sf-container">
        <div className="sf-collections-page__header">
          <p className="sf-collections-page__eyebrow">{copy.eyebrow}</p>
          <h1 className="sf-collections-page__title" id="collections-page-title">
            {copy.title}
          </h1>
        </div>

        <div className="sf-collections-page__content">
          {status === "loading" ? <CollectionRowsSkeleton /> : null}

          {status === "success" && collections.length > 0 ? (
            <div className="sf-collections-index">
              {collections.map((collection, index) => (
                <CollectionRow
                  key={collection.id ?? collection.slug}
                  collection={collection}
                  index={index}
                  language={language}
                  copy={copy}
                />
              ))}
            </div>
          ) : null}

          {status === "success" && collections.length === 0 ? (
            <p className="sf-collections-page__message">{copy.empty}</p>
          ) : null}

          {status === "error" ? (
            <div className="sf-collections-page__error" role="status">
              <p>{copy.unavailable}</p>
              <button
                className="sf-collections-page__retry"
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
