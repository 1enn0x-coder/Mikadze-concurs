import { Link } from "react-router-dom";
import SafeImage from "./SafeImage";
import { getItemIssue } from "./cartUtils";
import { formatMoney, formatMoneyForAria } from "../utils/currency";
import { useI18n } from "../i18n/I18nProvider";

function makeSafeId(value) {
  return String(value || "item").replace(/[^a-zA-Z0-9_-]/g, "-");
}

function getTranslatedIssue(item, t) {
  const stock = Number(item?.stock ?? 0);
  const quantity = Number(item?.quantity ?? 0);

  if (stock <= 0) {
    return t("cart.itemUnavailable");
  }

  if (quantity > stock) {
    return t("cart.onlyAvailable", { stock });
  }

  return "";
}

export default function CartLineItem({
  item,
  onIncrease,
  onDecrease,
  onRemove,
  onNavigate,
  classes = {},
  titleTag = "h2",
  noteTag = "p",
  issueTag = "p",
  priceTag = "p",
  removeInSide = false,
}) {
  const { t } = useI18n();

  const stock = Number(item.stock ?? 0);
  const quantity = Number(item.quantity ?? 0);
  const hasIssue = Boolean(getItemIssue(item));
  const issue = hasIssue ? getTranslatedIssue(item, t) : "";
  const maxReached = stock > 0 && quantity >= stock;
  const lineTotal = Number(item.price || 0) * quantity;

  const TitleTag = titleTag;
  const NoteTag = noteTag;
  const IssueTag = issueTag;
  const PriceTag = priceTag;

  const safeId = makeSafeId(item.variantId || item.productId || item.name);
  const titleId = `cart-item-title-${safeId}`;
  const variantId = `cart-item-variant-${safeId}`;
  const noteId = `cart-item-note-${safeId}`;
  const issueId = `cart-item-issue-${safeId}`;

  const color = item.selectedColor || item.color || t("cart.colorFallback");
  const size = item.selectedSize || item.size || t("cart.sizeFallback");
  const productUrl = item.slug ? `/product-details/${item.slug}` : "/products";

  const describedBy = [
    variantId,
    maxReached && !issue ? noteId : "",
    issue ? issueId : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article
      className={classes.row}
      role="listitem"
      aria-labelledby={titleId}
      aria-describedby={describedBy || undefined}
    >
      <Link
        to={productUrl}
        className={classes.imageLink}
        onClick={onNavigate}
        aria-label={t("cart.viewProduct", { name: item.name })}
      >
        <SafeImage
          src={item.image}
          alt={`${item.name}, ${color}, ${size}`}
          className={classes.image}
          fallbackClassName={classes.imageFallback}
          fallbackText={t("cart.noImage")}
          loading="lazy"
        />
      </Link>

      <div className={classes.content}>
        <div className={classes.top}>
          <div className={classes.meta}>
            <Link
              to={productUrl}
              className={classes.productLink}
              onClick={onNavigate}
            >
              <TitleTag id={titleId} className={classes.productName}>
                {item.name}
              </TitleTag>
            </Link>

            <p id={variantId} className={classes.variantText}>
              {color} / {size}
            </p>

            <div className={classes.controlsRow}>
              <div
                className={classes.qtyBox}
                role="group"
                aria-label={t("cart.quantityControls", { name: item.name })}
              >
                <button
                  type="button"
                  className={classes.qtyBtn}
                  onClick={() => onDecrease(item.variantId)}
                  aria-label={
                    quantity <= 1
                      ? t("cart.removeFromBag", { name: item.name })
                      : t("cart.decreaseQuantity", { name: item.name })
                  }
                >
                  <span aria-hidden="true">−</span>
                </button>

                <span
                  className={classes.qtyValue}
                  aria-label={t("cart.quantity", { quantity })}
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {quantity}
                </span>

                <button
                  type="button"
                  className={classes.qtyBtn}
                  onClick={() => onIncrease(item.variantId)}
                  disabled={stock <= 0 || quantity >= stock}
                  aria-label={t("cart.increaseQuantity", { name: item.name })}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>

              {!removeInSide ? (
                <button
                  type="button"
                  className={classes.removeBtn}
                  onClick={() => onRemove(item.variantId)}
                  aria-label={t("cart.removeFromBag", { name: item.name })}
                >
                  {t("cart.remove")}
                </button>
              ) : null}
            </div>

            {maxReached && !issue ? (
              <NoteTag
                id={noteId}
                className={classes.noteText}
                role="status"
                aria-live="polite"
              >
                {t("cart.maxQuantityReached")}
              </NoteTag>
            ) : null}

            {issue ? (
              <IssueTag id={issueId} className={classes.issueText} role="alert">
                {issue}
              </IssueTag>
            ) : null}
          </div>

          <div className={classes.side}>
            {removeInSide ? (
              <button
                type="button"
                className={classes.removeBtn}
                onClick={() => onRemove(item.variantId)}
                aria-label={t("cart.removeFromBag", { name: item.name })}
              >
                {t("cart.remove")}
              </button>
            ) : null}

            <PriceTag
              className={classes.price}
              aria-label={t("cart.lineTotal", {
                amount: formatMoneyForAria(lineTotal),
              })}
            >
              {formatMoney(lineTotal)}
            </PriceTag>
          </div>
        </div>
      </div>
    </article>
  );
}
