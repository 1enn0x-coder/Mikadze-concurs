import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchContentPages } from "../api";
import { useI18n } from "../i18n/I18nProvider";

const FALLBACK_FOOTER_PAGES = [
  { slug: "about", titleKey: "footer.about" },
  { slug: "contact", titleKey: "footer.contact" },
  { slug: "shipping-delivery", titleKey: "footer.shipping" },
  { slug: "returns-refunds", titleKey: "footer.returns" },
  { slug: "privacy-policy", titleKey: "footer.privacy" },
  { slug: "terms-and-conditions", titleKey: "footer.terms" },
  { slug: "cookie-policy", titleKey: "footer.cookie" },
];

const SHOP_PAGE_SLUGS = new Set(["about", "contact"]);

function getPageTitle(page, language, t) {
  if (!page) return "";

  if (page.titleKey) {
    return t(page.titleKey);
  }

  if (language === "ka") {
    return page.title_ka || page.title_en || page.slug;
  }

  return page.title_en || page.title_ka || page.slug;
}

function normalizePages(pages) {
  if (!Array.isArray(pages)) {
    return [];
  }

  return pages.filter((page) => page?.slug);
}

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { language, t } = useI18n();
  const [footerPages, setFooterPages] = useState([]);

  useEffect(() => {
    let ignore = false;

    async function loadFooterPages() {
      try {
        const pages = await fetchContentPages("footer");

        if (!ignore) {
          setFooterPages(normalizePages(pages));
        }
      } catch {
        if (!ignore) {
          setFooterPages([]);
        }
      }
    }

    loadFooterPages();

    return () => {
      ignore = true;
    };
  }, []);

  const pagesToShow =
    footerPages.length > 0 ? footerPages : FALLBACK_FOOTER_PAGES;

  const { shopPages, helpPages } = useMemo(() => {
    const shop = [];
    const help = [];

    pagesToShow.forEach((page) => {
      if (SHOP_PAGE_SLUGS.has(page.slug)) {
        shop.push(page);
      } else {
        help.push(page);
      }
    });

    return {
      shopPages: shop,
      helpPages: help,
    };
  }, [pagesToShow]);

  return (
    <footer className="bg-black text-white py-5" aria-label={t("footer.aria")}>
      <div className="container">
        <div className="row text-center text-md-start">
          <div className="col-12 col-md-6 col-lg-4 mb-4">
            <h2 className="h5 fw-bold">{t("footer.shop")}</h2>

            <nav aria-label={t("footer.shop")}>
              <ul className="list-unstyled m-0">
                <li className="mb-2">
                  <Link
                    to="/products"
                    className="text-white text-decoration-none"
                  >
                    {t("footer.products")}
                  </Link>
                </li>

                {shopPages.map((page) => (
                  <li className="mb-2" key={page.slug}>
                    <Link
                      to={`/${page.slug}`}
                      className="text-white text-decoration-none"
                    >
                      {getPageTitle(page, language, t)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="col-12 col-md-6 col-lg-4 mb-4">
            <h2 className="h5 fw-bold">{t("footer.customerHelp")}</h2>

            <nav aria-label={t("footer.customerHelp")}>
              <ul className="list-unstyled m-0">
                {helpPages.map((page) => (
                  <li className="mb-2" key={page.slug}>
                    <Link
                      to={`/${page.slug}`}
                      className="text-white text-decoration-none"
                    >
                      {getPageTitle(page, language, t)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <p className="small opacity-75 mt-3 mb-0">
              {t("footer.policyNote")}
            </p>
          </div>

          <div className="col-12 col-md-12 col-lg-4 mb-4 text-center">
            <h2 className="h5 fw-bold">{t("footer.businessInfo")}</h2>

            <p className="small opacity-75 mb-3">
              {t("footer.businessPlaceholder")}
            </p>

            <h3 className="h6 fw-semibold mt-4">{t("footer.followUs")}</h3>

            <p className="small opacity-75">{t("footer.followText")}</p>

            <div className="d-flex justify-content-center gap-3">
              <a
                href="https://www.instagram.com/luka_mikadze1/"
                target="_blank"
                rel="noopener noreferrer"
                className="d-flex align-items-center justify-content-center rounded-circle bg-white text-black"
                style={{ width: "40px", height: "40px" }}
                aria-label={t("footer.instagramAria")}
              >
                <i className="bi bi-instagram" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div className="border-top border-secondary pt-4 mt-3 text-center">
          <p className="small opacity-75 mb-0">
            © {currentYear} Mikadze. {t("footer.rights")}
          </p>
        </div>
      </div>
    </footer>
  );
}
