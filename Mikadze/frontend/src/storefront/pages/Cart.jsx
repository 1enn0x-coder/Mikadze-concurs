import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { assetUrl } from "../lib/assets.js";
import "./cart.css";

const CART_STORAGE_KEY = "mikadze-cart";

const COPY = {
  en: {
    title: "YOUR CART",
    item: "ITEM",
    items: "ITEMS",
    remove: "REMOVE",
    summary: "ORDER SUMMARY",
    subtotal: "Subtotal",
    delivery: "Delivery",
    atCheckout: "At checkout",
    total: "TOTAL",
    checkout: "PROCEED TO CHECKOUT",
    deliveryNote: "Delivery options selected at checkout.",
    emptyTitle: "YOUR CART IS EMPTY",
    emptyBody: "Add a piece from the collection to continue.",
    continueShopping: "SHOP PRODUCTS",
    decrease: "Decrease quantity",
    increase: "Increase quantity",
    quantity: "Quantity",
    maxStock: "Maximum available quantity reached.",
  },
  ka: {
    title: "თქვენი კალათა",
    item: "ნივთი",
    items: "ნივთი",
    remove: "წაშლა",
    summary: "შეკვეთის შეჯამება",
    subtotal: "ქვეჯამი",
    delivery: "მიწოდება",
    atCheckout: "ჩექაუთზე",
    total: "სულ",
    checkout: "ჩექაუთზე გადასვლა",
    deliveryNote: "მიწოდების ვარიანტს აირჩევთ ჩექაუთზე.",
    emptyTitle: "კალათა ცარიელია",
    emptyBody: "გასაგრძელებლად დაამატეთ სასურველი ნივთი.",
    continueShopping: "პროდუქტების ნახვა",
    decrease: "რაოდენობის შემცირება",
    increase: "რაოდენობის გაზრდა",
    quantity: "რაოდენობა",
    maxStock: "მიღწეულია ხელმისაწვდომი მაქსიმალური რაოდენობა.",
  },
};

function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  window.dispatchEvent(new CustomEvent("mikadze:cart-updated", { detail: cart }));
}

function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "₾0";
  }

  return `₾${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function localizedValue(item, field, language) {
  const primary = `${field}_${language === "ka" ? "ka" : "en"}`;
  const fallback = `${field}_${language === "ka" ? "en" : "ka"}`;

  return item?.[primary] || item?.[fallback] || "";
}

function normalizeQuantity(item) {
  const quantity = Math.max(1, Number(item?.quantity || 1));
  const stock = Number(item?.stock_quantity || 0);

  if (stock > 0) {
    return Math.min(quantity, stock);
  }

  return quantity;
}

function normalizeCart(items) {
  return items
    .filter((item) => Number(item?.variant_id) > 0)
    .map((item) => ({
      ...item,
      quantity: normalizeQuantity(item),
    }));
}

export default function Cart() {
  const { language } = useI18n();
  const copy = COPY[language] || COPY.en;
  const [cart, setCart] = useState(() => normalizeCart(readCart()));
  const [feedback, setFeedback] = useState("");

  const totalQuantity = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart],
  );

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
        0,
      ),
    [cart],
  );

  const commitCart = (nextCart) => {
    setCart(nextCart);
    writeCart(nextCart);
  };

  const updateQuantity = (variantId, delta) => {
    setFeedback("");

    const nextCart = cart.map((item) => {
      if (Number(item.variant_id) !== Number(variantId)) {
        return item;
      }

      const stock = Number(item.stock_quantity || 0);
      const currentQuantity = Number(item.quantity || 1);
      const upperLimit = stock > 0 ? stock : currentQuantity;
      const nextQuantity = Math.max(1, Math.min(currentQuantity + delta, upperLimit));

      if (delta > 0 && nextQuantity === currentQuantity && stock > 0) {
        setFeedback(copy.maxStock);
      }

      return {
        ...item,
        quantity: nextQuantity,
      };
    });

    commitCart(nextCart);
  };

  const removeItem = (variantId) => {
    setFeedback("");
    commitCart(
      cart.filter((item) => Number(item.variant_id) !== Number(variantId)),
    );
  };

  if (cart.length === 0) {
    return (
      <main className="sf-cart-page">
        <div className="sf-container">
          <div className="sf-cart-page__empty">
            <p className="sf-cart-page__empty-eyebrow">MIKADZE</p>
            <h1>{copy.emptyTitle}</h1>
            <p>{copy.emptyBody}</p>
            <Link className="sf-cart-page__empty-link" to="/products">
              {copy.continueShopping}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="sf-cart-page">
      <div className="sf-container">
        <header className="sf-cart-page__header">
          <h1>{copy.title}</h1>
          <p>
            {totalQuantity} {totalQuantity === 1 ? copy.item : copy.items}
          </p>
        </header>

        <div className="sf-cart-page__layout">
          <section className="sf-cart-page__items" aria-label={copy.title}>
            {cart.map((item) => {
              const name = localizedValue(item, "name", language) || "Product";
              const colorName = localizedValue(item, "color_name", language);
              const variantLabel = [colorName, item.size].filter(Boolean).join(" / ");
              const quantity = Number(item.quantity || 1);
              const stock = Number(item.stock_quantity || 0);
              const atMaximum = stock > 0 && quantity >= stock;
              const lineTotal = Number(item.price || 0) * quantity;

              return (
                <article className="sf-cart-item" key={item.variant_id}>
                  <Link
                    className="sf-cart-item__media"
                    to={`/products/${item.slug}`}
                    aria-label={name}
                  >
                    {item.image_url ? (
                      <img src={assetUrl(item.image_url)} alt="" />
                    ) : (
                      <span aria-hidden="true" />
                    )}
                  </Link>

                  <div className="sf-cart-item__details">
                    <Link className="sf-cart-item__name" to={`/products/${item.slug}`}>
                      {name}
                    </Link>

                    {variantLabel ? (
                      <p className="sf-cart-item__variant">{variantLabel}</p>
                    ) : null}

                    <p className="sf-cart-item__unit-price">{formatPrice(item.price)}</p>

                    <div
                      className="sf-cart-item__quantity"
                      aria-label={`${copy.quantity}: ${quantity}`}
                    >
                      <button
                        type="button"
                        aria-label={copy.decrease}
                        disabled={quantity <= 1}
                        onClick={() => updateQuantity(item.variant_id, -1)}
                      >
                        −
                      </button>
                      <span aria-live="polite">{quantity}</span>
                      <button
                        type="button"
                        aria-label={copy.increase}
                        disabled={atMaximum}
                        onClick={() => updateQuantity(item.variant_id, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="sf-cart-item__aside">
                    <p className="sf-cart-item__line-total">{formatPrice(lineTotal)}</p>
                    <button
                      className="sf-cart-item__remove"
                      type="button"
                      onClick={() => removeItem(item.variant_id)}
                    >
                      {copy.remove}
                    </button>
                  </div>
                </article>
              );
            })}

            <p className="sf-cart-page__feedback" aria-live="polite">
              {feedback}
            </p>
          </section>

          <aside className="sf-cart-summary" aria-labelledby="cart-summary-title">
            <h2 id="cart-summary-title">{copy.summary}</h2>

            <dl className="sf-cart-summary__rows">
              <div>
                <dt>{copy.subtotal}</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              <div>
                <dt>{copy.delivery}</dt>
                <dd>{copy.atCheckout}</dd>
              </div>
            </dl>

            <div className="sf-cart-summary__divider" />

            <div className="sf-cart-summary__total">
              <span>{copy.total}</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>

            <Link className="sf-cart-summary__checkout" to="/checkout">
              {copy.checkout}
            </Link>

            <p className="sf-cart-summary__note">{copy.deliveryNote}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
