import { Link } from "react-router-dom";
import { useI18n } from "../i18n/I18nProvider";

export default function NotFound() {
  const { t } = useI18n();

  return (
    <section
      className="d-flex flex-column justify-content-center align-items-center gap-3 text-center px-3"
      style={{
        minHeight: "100vh",
        backgroundColor: "#000000",
        color: "#ffffff",
      }}
      aria-labelledby="not-found-title"
    >
      <p className="display-1 fw-bold m-0" aria-hidden="true">
        404
      </p>

      <h1 id="not-found-title" className="mb-2">
        {t("notFound.title")}
      </h1>

      <p className="mb-4" style={{ maxWidth: "520px", opacity: 0.78 }}>
        {t("notFound.text")}
      </p>

      <Link to="/" className="btn btn-outline-light">
        {t("notFound.goHome")}
      </Link>
    </section>
  );
}
