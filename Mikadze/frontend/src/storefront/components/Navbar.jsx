import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import cartBag from "../assets/cart-bag.png";
import logo from "../assets/mikadze-logo.jpg";

const navItems = [
  { to: "/products", labelKey: "nav.shop" },
  { to: "/collections", labelKey: "nav.collections" },
];

function navClassName({ isActive }) {
  return `sf-navbar__link${isActive ? " is-active" : ""}`;
}

function cartClassName({ isActive }) {
  return `sf-navbar__cart${isActive ? " is-active" : ""}`;
}

export default function Navbar({ cartCount = 0 }) {
  const { language, setLanguage, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  return (
    <header className="sf-navbar">
      <div className="sf-container sf-navbar__inner">
        <Link
          className="sf-navbar__brand"
          to="/"
          aria-label={t("nav.logoAlt")}
          onClick={() => setMenuOpen(false)}
        >
          <img src={logo} alt="" />
        </Link>

        <nav className="sf-navbar__desktop-nav" aria-label={t("nav.primaryAria")}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              className={navClassName}
              to={item.to}
              onClick={() => setMenuOpen(false)}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="sf-navbar__actions">
          <div className="sf-language" aria-label={t("language.label")}>
            <button
              className={language === "en" ? "is-active" : ""}
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={language === "en"}
            >
              EN
            </button>
            <span aria-hidden="true">|</span>
            <button
              className={language === "ka" ? "is-active" : ""}
              type="button"
              onClick={() => setLanguage("ka")}
              aria-pressed={language === "ka"}
            >
              KA
            </button>
          </div>

          <NavLink
            className={cartClassName}
            to="/cart"
            aria-label={`${t("nav.cart")}: ${cartCount}`}
            onClick={() => setMenuOpen(false)}
          >
            <img src={cartBag} alt="" />
            <span className="sf-navbar__cart-count" aria-hidden="true">
              {cartCount}
            </span>
          </NavLink>

          <button
            className={`sf-navbar__menu-button${menuOpen ? " is-open" : ""}`}
            type="button"
            aria-label={menuOpen ? t("nav.closeMenu") : t("nav.menu")}
            aria-expanded={menuOpen}
            aria-controls="storefront-mobile-menu"
            onClick={() => setMenuOpen((current) => !current)}
          >
            <span aria-hidden="true" />
            <span aria-hidden="true" />
            <span aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        id="storefront-mobile-menu"
        className={`sf-mobile-menu${menuOpen ? " is-open" : ""}`}
      >
        <nav className="sf-container sf-mobile-menu__inner" aria-label={t("nav.primaryAria")}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              className={navClassName}
              to={item.to}
              onClick={() => setMenuOpen(false)}
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
          <NavLink
            className={navClassName}
            to="/track-order"
            onClick={() => setMenuOpen(false)}
          >
            {t("nav.trackOrder")}
          </NavLink>

          <div className="sf-mobile-menu__language">
            <button
              className={language === "en" ? "is-active" : ""}
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={language === "en"}
            >
              EN
            </button>
            <span aria-hidden="true">|</span>
            <button
              className={language === "ka" ? "is-active" : ""}
              type="button"
              onClick={() => setLanguage("ka")}
              aria-pressed={language === "ka"}
            >
              KA
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
