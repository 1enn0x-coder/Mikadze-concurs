import { Link, useNavigate, useOutletContext } from "react-router-dom";
import CartLineItem from "../components/CartLineItem";
import { getCartTotals } from "../components/cartUtils";
import styles from "./modules/CartPage.module.css";
import { formatMoney } from "../utils/currency";
import { useI18n } from "../i18n/I18nProvider";

export default function CartPage() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const {
    cart = [],
    removeFromCart,
    increaseQuantity,
    decreaseQuantity,
    cartStatus,
  } = useOutletContext();

  const { totalItems, subtotal, hasCheckoutIssues } = getCartTotals(cart);

  const itemText =
    totalItems === 1 ? t("cart.itemSingular") : t("cart.itemPlural");

  if (cart.length === 0) {
    return (
      <section className={styles.page} aria-labelledby="cart-empty-title">
        <div className={styles.shell}>
          <div className={styles.emptyState}>
            <p className={styles.eyebrow}>{t("cart.title")}</p>

            <h1 id="cart-empty-title" className={styles.emptyTitle}>
              {t("cart.emptyTitle")}
            </h1>

            <p className={styles.emptyText}>{t("cart.emptyDescription")}</p>

            <Link to="/products" className={styles.primaryBtn}>
              {t("cart.shopProducts")}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={styles.page} aria-labelledby="cart-title">
      <div className={styles.shell}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{t("cart.title")}</p>

            <h1 id="cart-title" className={styles.title}>
              {t("cart.reviewItems")}
            </h1>

            <p className={styles.subtitle} aria-live="polite">
              {totalItems} {itemText} {t("cart.inBag")}
            </p>
          </div>
        </header>

        <div
          className={`${styles.statusBanner} ${
            cartStatus?.text ? styles.statusBannerVisible : ""
          } ${
            cartStatus?.type === "error"
              ? styles.statusBannerError
              : cartStatus?.type === "success"
                ? styles.statusBannerSuccess
                : ""
          }`}
          role={cartStatus?.type === "error" ? "alert" : "status"}
          aria-live={cartStatus?.type === "error" ? "assertive" : "polite"}
          aria-atomic="true"
        >
          <span>{cartStatus?.text || ""}</span>
        </div>

        <div className={styles.grid}>
          <div className={styles.itemsCol}>
            <section
              className={styles.itemsCard}
              aria-labelledby="cart-items-title"
            >
              <h2 id="cart-items-title" className={styles.visuallyHidden}>
                {t("cart.itemsInBag")}
              </h2>

              <div role="list" aria-label={t("cart.cartItems")}>
                {cart.map((item) => (
                  <CartLineItem
                    key={item.variantId}
                    item={item}
                    onIncrease={increaseQuantity}
                    onDecrease={decreaseQuantity}
                    onRemove={removeFromCart}
                    classes={{
                      row: styles.itemRow,
                      imageLink: styles.imageLink,
                      image: styles.itemImage,
                      imageFallback: `${styles.itemImage} ${styles.itemImageFallback}`,
                      content: styles.itemMain,
                      top: styles.itemTop,
                      meta: styles.itemMeta,
                      productLink: styles.productLink,
                      productName: styles.productName,
                      variantText: styles.variantText,
                      controlsRow: styles.qtyRow,
                      qtyBox: styles.qtyBox,
                      qtyBtn: styles.qtyBtn,
                      qtyValue: styles.qtyValue,
                      removeBtn: styles.removeBtn,
                      noteText: styles.noteText,
                      issueText: styles.issueText,
                      side: styles.itemSide,
                      price: styles.itemPrice,
                    }}
                  />
                ))}
              </div>
            </section>
          </div>

          <aside
            className={styles.summaryCol}
            aria-labelledby="cart-summary-title"
          >
            <div className={styles.summaryCard}>
              <h2 id="cart-summary-title" className={styles.summaryTitle}>
                {t("cart.summary")}
              </h2>

              <div
                className={styles.summaryRows}
                aria-label={t("cart.cartTotals")}
                aria-live="polite"
                aria-atomic="true"
              >
                <div className={styles.summaryRow}>
                  <span>
                    {t("cart.subtotal")} ({totalItems} {itemText})
                  </span>

                  <strong>{formatMoney(subtotal)}</strong>
                </div>
              </div>

              <div className={styles.costNotes}>
                <p>{t("cart.shippingCalculated")}</p>
                <p>{t("cart.taxesCalculated")}</p>
              </div>

              {hasCheckoutIssues ? (
                <p
                  id="cart-checkout-issue"
                  className={styles.checkoutIssue}
                  role="alert"
                >
                  {t("cart.checkoutIssue")}
                </p>
              ) : null}

              <div className={styles.actions}>
                <button
                  type="button"
                  className={`${styles.primaryBtn} ${
                    hasCheckoutIssues ? styles.primaryBtnDisabled : ""
                  }`}
                  onClick={() => {
                    if (hasCheckoutIssues) return;
                    navigate("/checkout");
                  }}
                  disabled={hasCheckoutIssues}
                  aria-describedby={
                    hasCheckoutIssues ? "cart-checkout-issue" : undefined
                  }
                >
                  {t("cart.checkout")}
                </button>

                <Link to="/products" className={styles.secondaryBtn}>
                  {t("cart.continueShopping")}
                </Link>
              </div>

              <nav
                className={styles.linksRow}
                aria-label={t("cart.cartHelpLinks")}
              >
                <Link to="/shipping-delivery" className={styles.infoLink}>
                  {t("cart.shipping")}
                </Link>

                <Link to="/returns-refunds" className={styles.infoLink}>
                  {t("cart.returns")}
                </Link>
              </nav>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
