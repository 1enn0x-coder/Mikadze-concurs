import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { apiRequest } from "../lib/api.js";
import "./content-page.css";

const COPY = {
  en: {
    loading: "Loading page...",
    unavailable: "This page could not be loaded.",
    retry: "TRY AGAIN",
  },
  ka: {
    loading: "გვერდი იტვირთება...",
    unavailable: "გვერდის ჩატვირთვა ვერ მოხერხდა.",
    retry: "ხელახლა ცდა",
  },
};

function getLocalizedPageValue(page, field, language) {
  const localizedKey = `${field}_${language === "ka" ? "ka" : "en"}`;
  const fallbackKey = `${field}_${language === "ka" ? "en" : "ka"}`;

  return page?.[localizedKey] || page?.[fallbackKey] || "";
}

async function requestPage(slug, signal) {
  const response = await apiRequest(
    `/content-pages/${encodeURIComponent(slug)}`,
    { signal },
  );

  return response?.page || null;
}

export default function ContentPage() {
  const { slug = "" } = useParams();
  const { language } = useI18n();
  const copy = COPY[language] || COPY.en;
  const [requestState, setRequestState] = useState({
    slug: "",
    page: null,
    status: "loading",
  });

  useEffect(() => {
    const controller = new AbortController();

    requestPage(slug, controller.signal)
      .then((loadedPage) => {
        setRequestState({
          slug,
          page: loadedPage,
          status: loadedPage ? "success" : "error",
        });
      })
      .catch((error) => {
        if (error?.name === "AbortError") {
          return;
        }

        setRequestState({ slug, page: null, status: "error" });
      });

    return () => controller.abort();
  }, [slug]);

  const page = requestState.slug === slug ? requestState.page : null;
  const status = requestState.slug === slug ? requestState.status : "loading";

  const handleRetry = async () => {
    setRequestState({ slug, page: null, status: "loading" });

    try {
      const loadedPage = await requestPage(slug);
      setRequestState({
        slug,
        page: loadedPage,
        status: loadedPage ? "success" : "error",
      });
    } catch {
      setRequestState({ slug, page: null, status: "error" });
    }
  };

  const title = getLocalizedPageValue(page, "title", language);
  const body = getLocalizedPageValue(page, "body", language);

  return (
    <main className="sf-content-page" aria-busy={status === "loading"}>
      <div className="sf-container sf-content-page__inner">
        {status === "loading" ? (
          <p className="sf-content-page__message" role="status">
            {copy.loading}
          </p>
        ) : null}

        {status === "error" ? (
          <div className="sf-content-page__error" role="status">
            <p>{copy.unavailable}</p>
            <button type="button" onClick={handleRetry}>
              {copy.retry}
            </button>
          </div>
        ) : null}

        {status === "success" && page ? (
          <article className="sf-content-page__article">
            <h1>{title || page.slug}</h1>
            <div className="sf-content-page__body">{body}</div>
          </article>
        ) : null}
      </div>
    </main>
  );
}
