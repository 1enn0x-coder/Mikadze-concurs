import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { fetchFooterPages, fetchStoreSettings } from "../lib/api.js";

const fallbackPages = [
  { slug: "about", title_en: "About", title_ka: "ჩვენ შესახებ" },
  { slug: "contact", title_en: "Contact", title_ka: "კონტაქტი" },
  {
    slug: "shipping-delivery",
    title_en: "Shipping & Delivery",
    title_ka: "მიწოდება",
  },
  {
    slug: "returns-refunds",
    title_en: "Returns & Refunds",
    title_ka: "დაბრუნება და თანხის დაბრუნება",
  },
  {
    slug: "privacy-policy",
    title_en: "Privacy Policy",
    title_ka: "კონფიდენციალურობის პოლიტიკა",
  },
  {
    slug: "terms-and-conditions",
    title_en: "Terms & Conditions",
    title_ka: "წესები და პირობები",
  },
];

function localized(value, language, fallback = "") {
  return value?.[`${language === "ka" ? "title_ka" : "title_en"}`] || fallback;
}

export default function Footer() {
  const { language, t } = useI18n();
  const [pages, setPages] = useState([]);
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      fetchFooterPages({ signal: controller.signal }),
      fetchStoreSettings({ signal: controller.signal }),
    ]).then(([pagesResult, settingsResult]) => {
      if (controller.signal.aborted) {
        return;
      }

      if (pagesResult.status === "fulfilled") {
        setPages(pagesResult.value.pages || []);
      }

      if (settingsResult.status === "fulfilled") {
        setSettings(settingsResult.value.settings || null);
      }
    });

    return () => controller.abort();
  }, []);

  const informationPages = pages.length > 0 ? pages : fallbackPages;

  const socialLinks = useMemo(
    () =>
      [
        ["Instagram", settings?.instagram_url],
        ["Facebook", settings?.facebook_url],
        ["TikTok", settings?.tiktok_url],
      ].filter(([, url]) => Boolean(url)),
    [settings],
  );

  const storeName =
    settings?.[language === "ka" ? "store_name_ka" : "store_name_en"] ||
    "MIKADZE";

  const footerText =
    settings?.[language === "ka" ? "footer_text_ka" : "footer_text_en"] ||
    t("footer.tagline");

  return (
    <footer className="sf-footer" aria-label={t("footer.aria")}>
      <div className="sf-container sf-footer__inner">
        <div className="sf-footer__main">
          <section className="sf-footer__brand">
            <Link className="sf-footer__brand-name" to="/">
              {storeName}
            </Link>
            <p>{footerText}</p>
          </section>

          <section className="sf-footer__column">
            <h2>{t("footer.quickLinks")}</h2>
            <nav aria-label={t("footer.quickLinks")}>
              <Link to="/products">{t("footer.shop")}</Link>
              <Link to="/collections">{t("nav.collections")}</Link>
              <Link to="/track-order">{t("footer.trackOrder")}</Link>
            </nav>
          </section>

          <section className="sf-footer__column">
            <h2>{t("footer.information")}</h2>
            <nav aria-label={t("footer.information")}>
              {informationPages.map((page) => (
                <Link key={page.slug} to={`/pages/${page.slug}`}>
                  {localized(page, language, page.slug)}
                </Link>
              ))}
            </nav>
          </section>

          <section className="sf-footer__column">
            <h2>{t("footer.follow")}</h2>
            <nav aria-label={t("footer.follow")}>
              {socialLinks.length > 0 ? (
                socialLinks.map(([label, url]) => (
                  <a key={label} href={url} target="_blank" rel="noreferrer">
                    {label}
                  </a>
                ))
              ) : (
                <span className="sf-footer__muted">—</span>
              )}
            </nav>
          </section>
        </div>

        <div className="sf-footer__divider" />

        <div className="sf-footer__bottom">
          <p>
            © {new Date().getFullYear()} {storeName}. {t("footer.rights")}
          </p>
        </div>
      </div>
    </footer>
  );
}
