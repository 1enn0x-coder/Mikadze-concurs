import "./modules/CartDrawer.css";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import CartLineItem from "../components/CartLineItem";
import { getCartTotals } from "../components/cartUtils";
import { formatMoney } from "../utils/currency";
import { useI18n } from "../i18n/I18nProvider";

const CART_DRAWER_TITLE_ID = "cart-drawer-title";
const CART_DRAWER_DESCRIPTION_ID = "cart-drawer-description";
const CART_DRAWER_TOTAL_ID = "cart-drawer-total";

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

export default function CartDrawer({
  showCart,
  closeCart,
  cart,
  removeFromCart,
  increaseQuantity,
  decreaseQuantity,
  cartStatus,
}) {
  const navigate = useNavigate();
  const { t } = useI18n();

  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const lastFocusedElementRef = useRef(null);

  useEffect(() => {
    if (!showCart) return undefined;

    lastFocusedElementRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const animationFrameId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCart();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = getFocusableElements(panelRef.current);

      if (focusableElements.length === 0) {
        event.preventDefault();
        panelRef.current?.focus();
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
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;

      window.requestAnimationFrame(() => {
        const elementToRestore = lastFocusedElementRef.current;

        if (
          elementToRestore instanceof HTMLElement &&
          elementToRestore.isConnected
        ) {
          elementToRestore.focus();
        }
      });
    };
  }, [showCart, closeCart]);

  if (!showCart) return null;

  const { totalItems, subtotal, hasCheckoutIssues } = getCartTotals(cart);
  const isEmpty = cart.length === 0;

  const itemText =
    totalItems === 1 ? t("cart.itemSingular") : t("cart.itemPlural");

  return (
    <div className="blvck-cart-layer">
      <button
        type="button"
        className="blvck-cart-overlay"
        onClick={closeCart}
        aria-label={t("cart.closeCart")}
        tabIndex={-1}
      />

      <aside
        ref={panelRef}
        className="blvck-cart-panel bg-white d-flex flex-column"
        role="dialog"
        aria-modal="true"
        aria-labelledby={CART_DRAWER_TITLE_ID}
        aria-describedby={CART_DRAWER_DESCRIPTION_ID}
        tabIndex={-1}
      >
        <div className="blvck-cart-header d-flex justify-content-between align-items-center">
          <div>
            <h2 id={CART_DRAWER_TITLE_ID} className="blvck-cart-heading mb-0">
              {t("cart.title")}
            </h2>

            <p id={CART_DRAWER_DESCRIPTION_ID} className="blvck-cart-subtitle">
              {isEmpty
                ? t("cart.currentlyEmpty")
                : `${totalItems} ${itemText} ${t("cart.inBag")}.`}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            className="blvck-icon-btn"
            onClick={closeCart}
            aria-label={t("cart.closeCart")}
            type="button"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <div
          className={`blvck-cart-status ${
            cartStatus?.text ? "is-visible" : ""
          } ${
            cartStatus?.type === "error"
              ? "is-error"
              : cartStatus?.type === "success"
                ? "is-success"
                : ""
          }`}
          role={cartStatus?.type === "error" ? "alert" : "status"}
          aria-live={cartStatus?.type === "error" ? "assertive" : "polite"}
          aria-atomic="true"
        >
          <span>{cartStatus?.text || ""}</span>
        </div>

        <div className="blvck-cart-body flex-grow-1">
          {isEmpty ? (
            <div className="blvck-empty-state">
              <h3 className="blvck-empty-title">{t("cart.emptyTitle")}</h3>

              <p className="blvck-empty-text">{t("cart.emptyDescription")}</p>

              <button
                type="button"
                className="blvck-empty-btn"
                onClick={() => {
                  closeCart();
                  navigate("/products");
                }}
              >
                {t("cart.shopProducts")}
              </button>
            </div>
          ) : (
            <div
              className="blvck-cart-items"
              role="list"
              aria-label={t("cart.itemsInBag")}
            >
              {cart.map((item) => (
                <CartLineItem
                  key={item.variantId}
                  item={item}
                  onIncrease={increaseQuantity}
                  onDecrease={decreaseQuantity}
                  onRemove={removeFromCart}
                  onNavigate={closeCart}
                  removeInSide
                  titleTag="p"
                  noteTag="small"
                  issueTag="small"
                  priceTag="p"
                  classes={{
                    row: "blvck-main-item",
                    imageLink: "blvck-thumb-link",
                    image: "blvck-main-thumb",
                    imageFallback: "blvck-main-thumb blvck-main-thumb-fallback",
                    content: "blvck-main-info",
                    top: "blvck-main-top d-flex justify-content-between gap-3",
                    meta: "blvck-main-text",
                    productLink: "blvck-product-link",
                    productName: "blvck-product-name mb-1",
                    variantText: "blvck-product-variant mb-1",
                    controlsRow: "blvck-controls-row",
                    qtyBox: "blvck-qty-box d-inline-flex align-items-center",
                    qtyBtn: "blvck-qty-btn",
                    qtyValue: "blvck-qty-value",
                    removeBtn: "blvck-trash-btn",
                    noteText: "blvck-stock-note",
                    issueText: "blvck-item-warning",
                    side: "blvck-main-side text-end",
                    price: "blvck-price mb-0",
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="blvck-cart-footer mt-auto">
          <div
            id={CART_DRAWER_TOTAL_ID}
            className="blvck-subtotal-row d-flex justify-content-between align-items-center"
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="blvck-subtotal-label">
              {t("cart.subtotal")} ({totalItems} {itemText})
            </span>

            <span className="blvck-subtotal-value">
              {formatMoney(subtotal)}
            </span>
          </div>

          <div className="blvck-cost-notes">
            <p className="mb-1">{t("cart.shippingCalculated")}</p>
            <p className="mb-0">{t("cart.taxesCalculated")}</p>
          </div>

          {hasCheckoutIssues ? (
            <p
              id="cart-drawer-checkout-warning"
              className="blvck-checkout-warning"
              role="alert"
            >
              {t("cart.checkoutIssue")}
            </p>
          ) : null}

          <div className="blvck-footer-actions">
            <button
              className="blvck-checkout-btn w-100"
              onClick={() => {
                if (isEmpty || hasCheckoutIssues) return;
                closeCart();
                navigate("/checkout");
              }}
              disabled={isEmpty || hasCheckoutIssues}
              type="button"
              aria-describedby={
                hasCheckoutIssues
                  ? "cart-drawer-checkout-warning"
                  : CART_DRAWER_TOTAL_ID
              }
            >
              {t("cart.checkout")}
            </button>

            <button
              className="blvck-viewbag-btn w-100"
              onClick={() => {
                closeCart();
                navigate("/cart");
              }}
              type="button"
            >
              {t("cart.viewBag")}
            </button>
          </div>

          <nav
            className="blvck-help-links"
            aria-label={t("cart.cartHelpLinks")}
          >
            <Link
              to="/shipping-delivery"
              className="blvck-help-link"
              onClick={closeCart}
            >
              {t("cart.shipping")}
            </Link>

            <Link
              to="/returns-refunds"
              className="blvck-help-link"
              onClick={closeCart}
            >
              {t("cart.returns")}
            </Link>
          </nav>
        </div>
      </aside>
    </div>
  );
}
