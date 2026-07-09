import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/logo.jpg";
import { fetchCategories } from "../api";
import { useI18n } from "../i18n/I18nProvider";

const MOBILE_MENU_PANEL_ID = "mobile-menu-panel";
const MOBILE_MENU_TITLE_ID = "mobile-menu-title";
const MOBILE_CATEGORIES_ID = "mobile-categories-list";
const MOBILE_SEARCH_ID = "mobile-search-panel";
const DESKTOP_PRODUCTS_MENU_ID = "desktop-products-menu";

const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function getFocusableElements(container) {
  if (!container) return [];

  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      element instanceof HTMLElement &&
      element.offsetParent !== null &&
      element.getAttribute("aria-hidden") !== "true",
  );
}

export default function Navbar({ openCart, cartCount = 0 }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, setLanguage, t } = useI18n();

  const dropdownRef = useRef(null);
  const desktopProductsButtonRef = useRef(null);
  const desktopProductsMenuRef = useRef(null);

  const mobileMenuButtonRef = useRef(null);
  const mobileMenuPanelRef = useRef(null);
  const mobileMenuCloseButtonRef = useRef(null);
  const mobileSearchInputRef = useRef(null);

  const previousMobileMenuFocusRef = useRef(null);
  const shouldRestoreMobileMenuFocusRef = useRef(false);

  const [categories, setCategories] = useState([]);
  const [desktopProductsOpen, setDesktopProductsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [desktopSearchValue, setDesktopSearchValue] = useState("");
  const [mobileSearchValue, setMobileSearchValue] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const navClass = ({ isActive }) =>
    `nav-link custom-nav-link ${isActive ? "fw-semibold" : ""}`;

  const getCategoryName = (category) =>
    category[`name_${language}`] ||
    category.name ||
    category.name_en ||
    category.name_ka ||
    "Category";

  const closeMobileMenu = useCallback(({ restoreFocus = true } = {}) => {
    shouldRestoreMobileMenuFocusRef.current = restoreFocus;
    setMobileMenuOpen(false);
    setMobileCategoriesOpen(false);
  }, []);

  const openMobileMenu = () => {
    previousMobileMenuFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : mobileMenuButtonRef.current;

    shouldRestoreMobileMenuFocusRef.current = true;
    setMobileMenuOpen(true);
  };

  useEffect(() => {
    async function loadCategories() {
      try {
        const rows = await fetchCategories();
        setCategories(Array.isArray(rows) ? rows : []);
      } catch (error) {
        console.error("Failed to load navbar categories:", error);
        setCategories([]);
      }
    }

    loadCategories();
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDesktopProductsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    setDesktopProductsOpen(false);
    setMobileSearchOpen(false);

    shouldRestoreMobileMenuFocusRef.current = false;
    setMobileMenuOpen(false);
    setMobileCategoriesOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileSearchOpen) return undefined;

    const animationFrameId = window.requestAnimationFrame(() => {
      mobileSearchInputRef.current?.focus();
    });

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const animationFrameId = window.requestAnimationFrame(() => {
      mobileMenuCloseButtonRef.current?.focus();
    });

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileMenu({ restoreFocus: true });
        return;
      }

      if (event.key !== "Tab") return;

      const panel = mobileMenuPanelRef.current;
      const focusableElements = getFocusableElements(panel);

      if (focusableElements.length === 0) {
        event.preventDefault();
        panel?.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
        return;
      }

      if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen, closeMobileMenu]);

  useEffect(() => {
    if (mobileMenuOpen) return;
    if (!shouldRestoreMobileMenuFocusRef.current) return;

    const elementToRestore =
      previousMobileMenuFocusRef.current || mobileMenuButtonRef.current;

    shouldRestoreMobileMenuFocusRef.current = false;

    const animationFrameId = window.requestAnimationFrame(() => {
      if (
        elementToRestore instanceof HTMLElement &&
        elementToRestore.isConnected
      ) {
        elementToRestore.focus();
      }
    });

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [mobileMenuOpen]);

  const currentProductsParams = useMemo(() => {
    if (!location.pathname.startsWith("/products")) {
      return new URLSearchParams();
    }

    return new URLSearchParams(location.search);
  }, [location.pathname, location.search]);

  const buildProductsUrl = ({ category, search }) => {
    const params = new URLSearchParams(currentProductsParams);

    if (category !== undefined) {
      if (category) {
        params.set("category", category);
      } else {
        params.delete("category");
      }
    }

    if (search !== undefined) {
      if (search) {
        params.set("search", search);
      } else {
        params.delete("search");
      }
    }

    const queryString = params.toString();

    return `/products${queryString ? `?${queryString}` : ""}`;
  };

  const handleDesktopSearchSubmit = (event) => {
    event.preventDefault();

    const trimmedSearch = desktopSearchValue.trim();
    navigate(buildProductsUrl({ search: trimmedSearch }));
  };

  const handleMobileSearchSubmit = (event) => {
    event.preventDefault();

    const trimmedSearch = mobileSearchValue.trim();
    navigate(buildProductsUrl({ search: trimmedSearch }));
    setMobileSearchOpen(false);
  };

  const handleCartButtonClick = () => {
    if (typeof openCart === "function") {
      openCart();
      return;
    }

    navigate("/cart");
  };

  const focusFirstDesktopProductLink = () => {
    const firstLink = desktopProductsMenuRef.current?.querySelector("a");

    if (firstLink instanceof HTMLElement) {
      firstLink.focus();
    }
  };

  const handleDesktopProductsTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setDesktopProductsOpen(true);

      window.requestAnimationFrame(() => {
        focusFirstDesktopProductLink();
      });
    }

    if (event.key === "Escape") {
      setDesktopProductsOpen(false);
    }
  };

  const handleDesktopProductsMenuKeyDown = (event) => {
    if (event.key !== "Escape") return;

    event.preventDefault();
    setDesktopProductsOpen(false);
    desktopProductsButtonRef.current?.focus();
  };

  return (
    <>
      <nav className="custom-navbar" aria-label={t("nav.primaryAria")}>
        <div className="custom-navbar-inner">
          <Link to="/" className="navbar-brand d-flex align-items-center">
            <img src={logo} alt={t("nav.logoAlt")} className="navbar-logo" />
          </Link>

          <div className="desktop-nav">
            <ul className="navbar-nav desktop-nav-list">
              <li className="nav-item">
                <NavLink to="/" end className={navClass}>
                  {t("nav.home")}
                </NavLink>
              </li>

              <li
                className="nav-item nav-products-dropdown"
                ref={dropdownRef}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setDesktopProductsOpen(false);
                  }
                }}
              >
                <button
                  ref={desktopProductsButtonRef}
                  type="button"
                  className={`nav-link custom-nav-link nav-products-trigger ${
                    location.pathname.startsWith("/products")
                      ? "fw-semibold"
                      : ""
                  }`}
                  onClick={() => setDesktopProductsOpen((prev) => !prev)}
                  onKeyDown={handleDesktopProductsTriggerKeyDown}
                  aria-expanded={desktopProductsOpen}
                  aria-controls={DESKTOP_PRODUCTS_MENU_ID}
                  aria-haspopup="true"
                >
                  <span>{t("nav.products")}</span>
                  <i
                    className="bi bi-chevron-down nav-chevron"
                    aria-hidden="true"
                  />
                </button>

                {desktopProductsOpen ? (
                  <div
                    id={DESKTOP_PRODUCTS_MENU_ID}
                    ref={desktopProductsMenuRef}
                    className="nav-products-menu is-open"
                    aria-label={t("nav.productCategories")}
                    onKeyDown={handleDesktopProductsMenuKeyDown}
                  >
                    <Link
                      to={buildProductsUrl({ category: "" })}
                      className="nav-products-menu-item"
                      onClick={() => setDesktopProductsOpen(false)}
                    >
                      {t("nav.shopAll")}
                    </Link>

                    {categories.map((category) => (
                      <Link
                        key={category.id}
                        to={buildProductsUrl({ category: category.slug })}
                        className="nav-products-menu-item"
                        onClick={() => setDesktopProductsOpen(false)}
                      >
                        {getCategoryName(category)}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </li>

              <li className="nav-item">
                <NavLink to="/contact" className={navClass}>
                  {t("nav.contact")}
                </NavLink>
              </li>
            </ul>

            <div className="desktop-actions">
              <form
                className="navbar-search"
                onSubmit={handleDesktopSearchSubmit}
                role="search"
                aria-label={t("nav.searchProducts")}
              >
                <i
                  className="bi bi-search navbar-search-icon"
                  aria-hidden="true"
                />

                <input
                  type="search"
                  className="navbar-search-input"
                  placeholder={t("nav.search")}
                  value={desktopSearchValue}
                  onChange={(event) =>
                    setDesktopSearchValue(event.target.value)
                  }
                  aria-label={t("nav.searchProducts")}
                  autoComplete="off"
                />
              </form>

              <div
                className="language-switcher"
                aria-label={t("language.label")}
              >
                <button
                  type="button"
                  className={`language-switcher-btn ${
                    language === "ka" ? "is-active" : ""
                  }`}
                  onClick={() => setLanguage("ka")}
                  aria-pressed={language === "ka"}
                >
                  {t("language.georgian")}
                </button>

                <button
                  type="button"
                  className={`language-switcher-btn ${
                    language === "en" ? "is-active" : ""
                  }`}
                  onClick={() => setLanguage("en")}
                  aria-pressed={language === "en"}
                >
                  {t("language.english")}
                </button>
              </div>

              <button
                type="button"
                onClick={handleCartButtonClick}
                className="btn btn-outline-light text-white custom-cart-button"
                aria-label={t("nav.openCart", { count: cartCount })}
              >
                <i
                  className="bi bi-bag-fill fs-5 text-white"
                  aria-hidden="true"
                />{" "}
                <span className="text-white" aria-hidden="true">
                  ({cartCount})
                </span>
              </button>
            </div>
          </div>

          <div className="mobile-actions">
            <div
              className="mobile-language-switcher"
              aria-label={t("language.label")}
            >
              <button
                type="button"
                className={`mobile-language-btn ${
                  language === "ka" ? "is-active" : ""
                }`}
                onClick={() => setLanguage("ka")}
                aria-pressed={language === "ka"}
              >
                {t("language.georgian")}
              </button>

              <button
                type="button"
                className={`mobile-language-btn ${
                  language === "en" ? "is-active" : ""
                }`}
                onClick={() => setLanguage("en")}
                aria-pressed={language === "en"}
              >
                {t("language.english")}
              </button>
            </div>

            <button
              type="button"
              className="mobile-icon-button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label={
                mobileSearchOpen ? t("nav.closeSearch") : t("nav.openSearch")
              }
              aria-expanded={mobileSearchOpen}
              aria-controls={MOBILE_SEARCH_ID}
            >
              <i className="bi bi-search" aria-hidden="true" />
            </button>

            <button
              type="button"
              className="mobile-icon-button"
              onClick={handleCartButtonClick}
              aria-label={t("nav.openCart", { count: cartCount })}
            >
              <i className="bi bi-bag-fill" aria-hidden="true" />
              <span className="mobile-cart-count" aria-hidden="true">
                {cartCount}
              </span>
            </button>

            <button
              ref={mobileMenuButtonRef}
              type="button"
              className="mobile-icon-button"
              onClick={openMobileMenu}
              aria-label={t("nav.openMenu")}
              aria-expanded={mobileMenuOpen}
              aria-controls={MOBILE_MENU_PANEL_ID}
            >
              <i className="bi bi-list" aria-hidden="true" />
            </button>
          </div>
        </div>

        {mobileSearchOpen ? (
          <div id={MOBILE_SEARCH_ID} className="mobile-search-bar">
            <form
              className="mobile-search-form"
              onSubmit={handleMobileSearchSubmit}
              role="search"
              aria-label={t("nav.searchProducts")}
            >
              <i
                className="bi bi-search navbar-search-icon"
                aria-hidden="true"
              />

              <input
                ref={mobileSearchInputRef}
                type="search"
                className="mobile-search-input"
                placeholder={t("nav.searchProducts")}
                value={mobileSearchValue}
                onChange={(event) => setMobileSearchValue(event.target.value)}
                aria-label={t("nav.searchProducts")}
                autoComplete="off"
              />
            </form>
          </div>
        ) : null}
      </nav>

      {mobileMenuOpen ? (
        <div className="mobile-menu-shell">
          <button
            type="button"
            className="mobile-menu-overlay"
            onClick={() => closeMobileMenu({ restoreFocus: true })}
            aria-label={t("nav.closeMenu")}
            tabIndex={-1}
          />

          <div
            id={MOBILE_MENU_PANEL_ID}
            ref={mobileMenuPanelRef}
            className="mobile-menu-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={MOBILE_MENU_TITLE_ID}
            tabIndex={-1}
          >
            <div className="mobile-menu-header">
              <span id={MOBILE_MENU_TITLE_ID}>{t("nav.menu")}</span>

              <button
                ref={mobileMenuCloseButtonRef}
                type="button"
                className="mobile-menu-close"
                onClick={() => closeMobileMenu({ restoreFocus: true })}
                aria-label={t("nav.closeMenu")}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>

            <div className="mobile-menu-body">
              <Link
                to="/"
                className="mobile-menu-link"
                onClick={() => closeMobileMenu({ restoreFocus: false })}
              >
                {t("nav.home")}
              </Link>

              <button
                type="button"
                className="mobile-menu-link mobile-menu-link-button"
                onClick={() => setMobileCategoriesOpen((prev) => !prev)}
                aria-expanded={mobileCategoriesOpen}
                aria-controls={MOBILE_CATEGORIES_ID}
              >
                <span>{t("nav.products")}</span>
                <i
                  className="bi bi-chevron-down nav-chevron"
                  aria-hidden="true"
                />
              </button>

              <div
                id={MOBILE_CATEGORIES_ID}
                className={`mobile-categories-block ${
                  mobileCategoriesOpen ? "is-open" : ""
                }`}
              >
                <Link
                  to={buildProductsUrl({ category: "" })}
                  className="mobile-category-link"
                  onClick={() => closeMobileMenu({ restoreFocus: false })}
                >
                  {t("nav.shopAll")}
                </Link>

                {categories.map((category) => (
                  <Link
                    key={category.id}
                    to={buildProductsUrl({ category: category.slug })}
                    className="mobile-category-link"
                    onClick={() => closeMobileMenu({ restoreFocus: false })}
                  >
                    {getCategoryName(category)}
                  </Link>
                ))}
              </div>

              <Link
                to="/contact"
                className="mobile-menu-link"
                onClick={() => closeMobileMenu({ restoreFocus: false })}
              >
                {t("nav.contact")}
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
