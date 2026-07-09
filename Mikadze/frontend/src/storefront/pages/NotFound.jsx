import { Link } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import "./not-found.css";

const COPY = {
  en: {
    eyebrow: "ERROR / 404",
    title: "Page not found.",
    body:
      "The page may have moved, the link may be outdated, or this route does not exist.",
    shop: "BACK TO SHOP",
    home: "RETURN HOME",
  },
  ka: {
    eyebrow: "შეცდომა / 404",
    title: "გვერდი ვერ მოიძებნა.",
    body:
      "გვერდი შესაძლოა გადატანილია, ბმული მოძველებულია ან ეს მისამართი არ არსებობს.",
    shop: "მაღაზიაში დაბრუნება",
    home: "მთავარ გვერდზე",
  },
};

export default function NotFound() {
  const { language } = useI18n();
  const copy = COPY[language] || COPY.en;

  return (
    <main className="sf-not-found sf-page">
      <div className="sf-container sf-not-found__layout">
        <section className="sf-not-found__copy" aria-labelledby="not-found-title">
          <p className="sf-not-found__eyebrow">{copy.eyebrow}</p>
          <h1 id="not-found-title" className="sf-not-found__title">
            {copy.title}
          </h1>
          <p className="sf-not-found__body">{copy.body}</p>

          <div className="sf-not-found__actions">
            <Link
              className="sf-button sf-button--primary sf-not-found__shop"
              to="/products"
            >
              {copy.shop}
            </Link>
            <Link className="sf-not-found__home" to="/">
              {copy.home}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <aside className="sf-not-found__visual" aria-hidden="true">
          <div className="sf-not-found__visual-topline">
            <span>MIKADZE</span>
            <span>ERROR INDEX</span>
          </div>

          <div className="sf-not-found__code">404</div>

          <div className="sf-not-found__visual-bottomline">
            <span>PAGE / NOT / FOUND</span>
            <span>RETURN / CONTINUE</span>
          </div>
        </aside>
      </div>
    </main>
  );
}
