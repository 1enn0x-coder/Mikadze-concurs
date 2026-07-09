import { useEffect, useState } from "react";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import ProductGrid from "../components/ProductGrid.jsx";
import {
  SELECTED_PRODUCT_LIMIT,
  SELECTED_PRODUCT_SLUGS,
} from "../config/selected-products.js";
import { fetchProducts } from "../lib/api.js";
import "./selected-pieces.css";

function chooseSelectedProducts(products) {
  const productList = Array.isArray(products) ? products : [];
  const productsBySlug = new Map(
    productList
      .filter((product) => product?.slug)
      .map((product) => [product.slug, product]),
  );

  const selected = [];
  const selectedSlugs = new Set();

  SELECTED_PRODUCT_SLUGS.forEach((slug) => {
    const product = productsBySlug.get(slug);

    if (product && selected.length < SELECTED_PRODUCT_LIMIT) {
      selected.push(product);
      selectedSlugs.add(slug);
    }
  });

  for (const product of productList) {
    if (selected.length >= SELECTED_PRODUCT_LIMIT) {
      break;
    }

    if (!product?.slug || selectedSlugs.has(product.slug)) {
      continue;
    }

    selected.push(product);
    selectedSlugs.add(product.slug);
  }

  return selected;
}

function SelectedPiecesSkeleton() {
  return (
    <div className="sf-selected-pieces__skeleton-grid" aria-hidden="true">
      {Array.from({ length: SELECTED_PRODUCT_LIMIT }, (_, index) => (
        <div className="sf-selected-pieces__skeleton-card" key={index}>
          <div className="sf-selected-pieces__skeleton-media" />
          <div className="sf-selected-pieces__skeleton-info">
            <span />
            <span />
          </div>
        </div>
      ))}
    </div>
  );
}

async function requestSelectedProducts(signal) {
  const response = await fetchProducts({ signal });
  return chooseSelectedProducts(response?.products);
}

export default function SelectedPieces() {
  const { t } = useI18n();
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const controller = new AbortController();

    requestSelectedProducts(controller.signal)
      .then((selectedProducts) => {
        setProducts(selectedProducts);
        setStatus("success");
      })
      .catch((error) => {
        if (error?.name === "AbortError") {
          return;
        }

        setProducts([]);
        setStatus("error");
      });

    return () => controller.abort();
  }, []);

  const handleRetry = async () => {
    setStatus("loading");

    try {
      const selectedProducts = await requestSelectedProducts();
      setProducts(selectedProducts);
      setStatus("success");
    } catch {
      setProducts([]);
      setStatus("error");
    }
  };

  return (
    <section
      className="sf-selected-pieces"
      aria-labelledby="selected-pieces-title"
      aria-busy={status === "loading"}
    >
      <div className="sf-container">
        <h2 className="sf-selected-pieces__title" id="selected-pieces-title">
          {t("home.selectedPieces")}
        </h2>

        <div className="sf-selected-pieces__content">
          {status === "loading" ? <SelectedPiecesSkeleton /> : null}

          {status === "success" && products.length > 0 ? (
            <ProductGrid products={products} />
          ) : null}

          {status === "success" && products.length === 0 ? (
            <p className="sf-selected-pieces__message">
              {t("home.noSelectedPieces")}
            </p>
          ) : null}

          {status === "error" ? (
            <div className="sf-selected-pieces__error" role="status">
              <p>{t("home.selectedPiecesUnavailable")}</p>
              <button
                className="sf-selected-pieces__retry"
                type="button"
                onClick={handleRetry}
              >
                {t("home.tryAgain")}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
