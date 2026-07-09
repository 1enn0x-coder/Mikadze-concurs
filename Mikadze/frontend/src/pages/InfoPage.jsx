import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchContentPageBySlug } from "../api";
import { useI18n } from "../i18n/I18nProvider";

function getLocalizedField(page, fieldName, language) {
  if (!page) {
    return "";
  }

  return page[`${fieldName}_${language}`] || page[`${fieldName}_en`] || "";
}

function setMetaTag({ selector, attributeName, attributeValue, content }) {
  if (!content) {
    return;
  }

  let tag = document.head.querySelector(selector);

  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attributeName, attributeValue);
    document.head.appendChild(tag);
  }

  tag.setAttribute("content", content);
}

function setCanonicalTag(url) {
  if (!url) {
    return;
  }

  let tag = document.head.querySelector('link[rel="canonical"]');

  if (!tag) {
    tag = document.createElement("link");
    tag.setAttribute("rel", "canonical");
    document.head.appendChild(tag);
  }

  tag.setAttribute("href", url);
}

function formatUpdatedDate(value, language) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const locale = language === "ka" ? "ka-GE" : "en-GB";

  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

function getPlainTextPreview(text, maxLength = 155) {
  const cleaned = String(text || "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return "";
  }

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return `${cleaned.slice(0, maxLength - 1).trim()}…`;
}

export default function InfoPage({ slug }) {
  const { language, t } = useI18n();

  const [page, setPage] = useState(null);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isActive = true;

    async function loadPage() {
      try {
        setStatus("loading");
        setErrorMessage("");

        const contentPage = await fetchContentPageBySlug(slug);

        if (!isActive) {
          return;
        }

        setPage(contentPage);
        setStatus("success");
      } catch (error) {
        if (!isActive) {
          return;
        }

        setStatus("error");
        setErrorMessage(error.message || t("common.pageCouldNotBeFound"));
      }
    }

    loadPage();

    return () => {
      isActive = false;
    };
  }, [slug, t]);

  const localizedPage = useMemo(() => {
    if (!page) {
      return {
        title: "",
        body: "",
        metaTitle: "",
        metaDescription: "",
        updatedDate: "",
      };
    }

    const title = getLocalizedField(page, "title", language);
    const body = getLocalizedField(page, "body", language);
    const metaTitle = getLocalizedField(page, "meta_title", language) || title;
    const metaDescription =
      getLocalizedField(page, "meta_description", language) ||
      getPlainTextPreview(body);

    return {
      title,
      body,
      metaTitle,
      metaDescription,
      updatedDate: formatUpdatedDate(page.updated_at, language),
    };
  }, [page, language]);

  useEffect(() => {
    if (!page || status !== "success") {
      return;
    }

    const pageTitle = localizedPage.metaTitle || localizedPage.title;

    if (pageTitle) {
      document.title = `${pageTitle} | Mikadze`;
    }

    setMetaTag({
      selector: 'meta[name="description"]',
      attributeName: "name",
      attributeValue: "description",
      content: localizedPage.metaDescription,
    });

    setMetaTag({
      selector: 'meta[property="og:title"]',
      attributeName: "property",
      attributeValue: "og:title",
      content: pageTitle ? `${pageTitle} | Mikadze` : "",
    });

    setMetaTag({
      selector: 'meta[property="og:description"]',
      attributeName: "property",
      attributeValue: "og:description",
      content: localizedPage.metaDescription,
    });

    setMetaTag({
      selector: 'meta[property="og:type"]',
      attributeName: "property",
      attributeValue: "og:type",
      content: "website",
    });

    if (typeof window !== "undefined") {
      setCanonicalTag(window.location.href);
    }
  }, [page, status, localizedPage]);

  if (status === "loading") {
    return (
      <main
        className="py-5"
        style={{
          background: "#f6f4f0",
          minHeight: "70vh",
          color: "#111111",
        }}
        aria-live="polite"
      >
        <div className="container">
          <div
            className="mx-auto bg-white rounded-4 shadow-sm p-4 p-md-5"
            style={{ maxWidth: "900px" }}
          >
            <p className="text-muted mb-0">{t("common.loadingPage")}</p>
          </div>
        </div>
      </main>
    );
  }

  if (status === "error" || !page) {
    return (
      <main
        className="py-5"
        style={{
          background: "#f6f4f0",
          minHeight: "70vh",
          color: "#111111",
        }}
      >
        <div className="container">
          <div
            className="mx-auto bg-white rounded-4 shadow-sm p-4 p-md-5"
            style={{ maxWidth: "900px" }}
          >
            <h1 className="h2 fw-bold mb-3 text-dark">
              {t("common.pageNotAvailable")}
            </h1>

            <p className="text-muted mb-4">
              {errorMessage || t("common.pageCouldNotBeFound")}
            </p>

            <Link to="/" className="btn btn-dark">
              {t("common.backToHome")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const hasBody = Boolean(localizedPage.body.trim());

  return (
    <main
      className="py-5"
      style={{
        background: "#f6f4f0",
        minHeight: "70vh",
        color: "#111111",
      }}
    >
      <div className="container">
        <article
          className="mx-auto bg-white rounded-4 shadow-sm p-4 p-md-5"
          style={{ maxWidth: "900px" }}
        >
          <header className="mb-4 pb-4 border-bottom">
            <div className="d-flex flex-column flex-md-row align-items-md-start justify-content-between gap-3">
              <div>
                <p
                  className="text-uppercase fw-semibold small mb-2"
                  style={{ letterSpacing: "0.08em", color: "#6c757d" }}
                >
                  Mikadze
                </p>

                <h1 className="display-6 fw-bold mb-3 text-dark">
                  {localizedPage.title || t("common.pageNotAvailable")}
                </h1>

                {localizedPage.updatedDate ? (
                  <p className="small text-muted mb-0">
                    {t("info.lastUpdated")}: {localizedPage.updatedDate}
                  </p>
                ) : null}
              </div>

              {page.requires_owner_review ? (
                <span className="badge text-bg-warning align-self-start">
                  {t("info.ownerReviewLabel")}
                </span>
              ) : null}
            </div>

            {page.requires_owner_review ? (
              <div
                className="small mt-4 mb-0 rounded-3 p-3"
                style={{
                  background: "#fff8e1",
                  border: "1px solid #f0d98c",
                  color: "#5f4700",
                }}
              >
                {t("info.ownerReview")}
              </div>
            ) : null}
          </header>

          <div
            className="fs-6 lh-lg text-dark"
            style={{
              whiteSpace: "pre-line",
              maxWidth: "760px",
            }}
          >
            {hasBody ? (
              localizedPage.body
            ) : (
              <p className="text-muted mb-0">{t("info.emptyBody")}</p>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
