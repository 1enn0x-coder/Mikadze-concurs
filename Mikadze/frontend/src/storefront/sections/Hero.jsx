import { Link } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import heroHoodie from "../assets/hero-hoodie-desktop.png";
import heroSweatshirt from "../assets/hero-sweatshirt-desktop.png";
import heroTee from "../assets/hero-tee-desktop.png";
import "./hero.css";

export default function Hero() {
  const { t } = useI18n();

  return (
    <section className="sf-home-hero" aria-labelledby="home-hero-title">
      <div className="sf-container sf-home-hero__inner">
        <div className="sf-home-hero__content">
          <h1 className="sf-home-hero__title" id="home-hero-title">
            {t("home.heroTitle")}
          </h1>

          <p className="sf-home-hero__copy">{t("home.heroDescription")}</p>

          <div className="sf-home-hero__actions">
            <Link
              className="sf-home-hero__cta sf-home-hero__cta--primary"
              to="/products"
            >
              {t("home.heroShopProducts")}
            </Link>

            <Link
              className="sf-home-hero__cta sf-home-hero__cta--secondary"
              to="/collections"
            >
              {t("home.heroViewCollections")}
            </Link>
          </div>
        </div>

        <div className="sf-home-hero__art" aria-hidden="true">
          <img
            className="sf-home-hero__piece sf-home-hero__piece--sweatshirt"
            src={heroSweatshirt}
            alt=""
            decoding="async"
          />

          <img
            className="sf-home-hero__piece sf-home-hero__piece--tee"
            src={heroTee}
            alt=""
            decoding="async"
          />

          <img
            className="sf-home-hero__piece sf-home-hero__piece--hoodie"
            src={heroHoodie}
            alt=""
            decoding="async"
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}
