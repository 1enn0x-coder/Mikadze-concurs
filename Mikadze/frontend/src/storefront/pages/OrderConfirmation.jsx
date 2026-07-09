import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { apiRequest } from "../lib/api.js";
import "./order-confirmation.css";

const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

const COPY = {
  en: {
    eyebrow: "ORDER CONFIRMED",
    title: "Thank you for your order",
    intro:
      "Your payment was successful and your order has been received by MIKADZE.",
    orderNumber: "Order number",
    placed: "Placed",
    payment: "Payment",
    orderStatus: "Order status",
    customer: "Customer",
    deliveryCity: "Delivery city",
    deliveryMethod: "Delivery method",
    itemsTitle: "ORDER ITEMS",
    item: "ITEM",
    quantity: "QTY",
    unitPrice: "UNIT",
    lineTotal: "TOTAL",
    summaryTitle: "ORDER SUMMARY",
    subtotal: "Subtotal",
    delivery: "Delivery",
    discount: "Discount",
    total: "Total",
    paymentReference: "Payment reference",
    continueShopping: "CONTINUE SHOPPING",
    viewProducts: "SHOP PRODUCTS",
    note:
      "Keep your order number. You will use it to identify this order when tracking or contacting support.",
    loadError: "Order confirmation could not be loaded.",
    invalidToken: "This order confirmation link is invalid.",
    retry: "TRY AGAIN",
    loading: "LOADING ORDER...",
    free: "FREE",
    unknown: "Unknown",
    paid: "Paid",
    pending: "Pending",
    failed: "Failed",
    cancelled: "Cancelled",
    refunded: "Refunded",
    new: "New",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    returned: "Returned",
  },
  ka: {
    eyebrow: "შეკვეთა დადასტურებულია",
    title: "გმადლობთ შეკვეთისთვის",
    intro:
      "გადახდა წარმატებით დასრულდა და თქვენი შეკვეთა მიღებულია MIKADZE-ის მიერ.",
    orderNumber: "შეკვეთის ნომერი",
    placed: "შექმნის თარიღი",
    payment: "გადახდა",
    orderStatus: "შეკვეთის სტატუსი",
    customer: "მომხმარებელი",
    deliveryCity: "მიტანის ქალაქი",
    deliveryMethod: "მიტანის მეთოდი",
    itemsTitle: "შეკვეთილი ნივთები",
    item: "ნივთი",
    quantity: "რაოდ.",
    unitPrice: "ერთეული",
    lineTotal: "ჯამი",
    summaryTitle: "შეკვეთის შეჯამება",
    subtotal: "ქვეჯამი",
    delivery: "მიტანა",
    discount: "ფასდაკლება",
    total: "სულ",
    paymentReference: "გადახდის რეფერენსი",
    continueShopping: "შოპინგის გაგრძელება",
    viewProducts: "პროდუქტების ნახვა",
    note:
      "შეინახეთ შეკვეთის ნომერი. ის დაგჭირდებათ შეკვეთის მოძიების ან მხარდაჭერასთან დაკავშირებისას.",
    loadError: "შეკვეთის დადასტურების ჩატვირთვა ვერ მოხერხდა.",
    invalidToken: "შეკვეთის დადასტურების ბმული არასწორია.",
    retry: "ხელახლა ცდა",
    loading: "შეკვეთა იტვირთება...",
    free: "უფასო",
    unknown: "უცნობი",
    paid: "გადახდილი",
    pending: "მოლოდინში",
    failed: "წარუმატებელი",
    cancelled: "გაუქმებული",
    refunded: "დაბრუნებული თანხა",
    new: "ახალი",
    confirmed: "დადასტურებული",
    processing: "მუშავდება",
    shipped: "გაგზავნილი",
    delivered: "მიტანილი",
    returned: "დაბრუნებული",
  },
};

function formatMoney(value, currency = "GEL") {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "—";
  }

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);

  return String(currency || "GEL").toUpperCase() === "GEL"
    ? `₾${formatted}`
    : `${formatted} ${String(currency || "").toUpperCase()}`;
}

function formatDate(value, language) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(language === "ka" ? "ka-GE" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function localizedSnapshot(item, key, language) {
  return (
    item?.[`${key}_${language}_snapshot`] ||
    item?.[`${key}_en_snapshot`] ||
    item?.[`${key}_ka_snapshot`] ||
    ""
  );
}

function localizedDeliveryName(order, language) {
  return (
    order?.delivery?.[`name_${language}`] ||
    order?.delivery?.name_en ||
    order?.delivery?.name_ka ||
    order?.[`delivery_name_${language}_snapshot`] ||
    order?.delivery_name_en_snapshot ||
    order?.delivery_name_ka_snapshot ||
    order?.shipping_method ||
    "—"
  );
}

function statusLabel(value, copy) {
  const normalized = String(value || "").toLowerCase();
  return copy[normalized] || copy.unknown;
}

function paymentStatusClass(status) {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "paid" || normalized === "succeeded") {
    return "is-positive";
  }

  if (["failed", "cancelled"].includes(normalized)) {
    return "is-negative";
  }

  return "is-neutral";
}

export default function OrderConfirmation() {
  const { publicToken = "" } = useParams();
  const { language } = useI18n();
  const copy = COPY[language] || COPY.en;
  const normalizedToken = String(publicToken).trim().toLowerCase();
  const tokenIsValid = TOKEN_PATTERN.test(normalizedToken);

  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState(tokenIsValid ? "loading" : "invalid");
  const [error, setError] = useState("");

  const loadOrder = async (signal) => {
    if (!tokenIsValid) {
      setStatus("invalid");
      return;
    }

    setStatus("loading");
    setError("");

    try {
      const data = await apiRequest(
        `/orders/confirmation/${normalizedToken}`,
        { signal },
      );

      setOrder(data?.order || null);
      setStatus("success");
    } catch (requestError) {
      if (requestError?.name === "AbortError") {
        return;
      }

      setError(requestError?.message || copy.loadError);
      setStatus("error");
    }
  };

  useEffect(() => {
    if (!tokenIsValid) {
      return undefined;
    }

    const controller = new AbortController();

    apiRequest(`/orders/confirmation/${normalizedToken}`, {
      signal: controller.signal,
    })
      .then((data) => {
        setOrder(data?.order || null);
        setStatus("success");
      })
      .catch((requestError) => {
        if (requestError?.name === "AbortError") {
          return;
        }

        setError(requestError?.message || copy.loadError);
        setStatus("error");
      });

    return () => controller.abort();
  }, [copy.loadError, normalizedToken, tokenIsValid]);

  const items = Array.isArray(order?.items) ? order.items : [];
  const currency = order?.currency || order?.payment?.currency || "GEL";

  const deliveryAmount = Number(
    order?.delivery?.price_gel ??
      order?.delivery_price_gel ??
      order?.shipping_amount ??
      0,
  );

  const itemCount = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item?.quantity || 0)),
    0,
  );

  if (status === "invalid") {
    return (
      <main className="sf-order-confirmation sf-page">
        <div className="sf-container sf-order-confirmation__state">
          <p className="sf-order-confirmation__eyebrow">{copy.eyebrow}</p>
          <h1>{copy.invalidToken}</h1>
          <Link className="sf-button sf-button--primary" to="/products">
            {copy.viewProducts}
          </Link>
        </div>
      </main>
    );
  }

  if (status === "loading") {
    return (
      <main className="sf-order-confirmation sf-page">
        <div
          className="sf-container sf-order-confirmation__loading"
          aria-live="polite"
        >
          <span className="sf-order-confirmation__loader" aria-hidden="true" />
          <p>{copy.loading}</p>
        </div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="sf-order-confirmation sf-page">
        <div className="sf-container sf-order-confirmation__state">
          <p className="sf-order-confirmation__eyebrow">{copy.eyebrow}</p>
          <h1>{copy.loadError}</h1>
          <p>{error}</p>
          <button
            className="sf-button sf-button--primary"
            type="button"
            onClick={() => loadOrder()}
          >
            {copy.retry}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="sf-order-confirmation sf-page">
      <div className="sf-container">
        <header className="sf-order-confirmation__hero">
          <div className="sf-order-confirmation__hero-copy">
            <p className="sf-order-confirmation__eyebrow">{copy.eyebrow}</p>
            <h1>{copy.title}</h1>
            <p className="sf-order-confirmation__intro">{copy.intro}</p>
          </div>

          <div className="sf-order-confirmation__mark" aria-hidden="true">
            <span>✓</span>
          </div>
        </header>

        <section
          className="sf-order-confirmation__meta"
          aria-label={copy.orderNumber}
        >
          <div>
            <span>{copy.orderNumber}</span>
            <strong>{order?.order_number || "—"}</strong>
          </div>
          <div>
            <span>{copy.placed}</span>
            <strong>{formatDate(order?.created_at, language)}</strong>
          </div>
          <div>
            <span>{copy.payment}</span>
            <strong
              className={`sf-order-confirmation__status ${paymentStatusClass(
                order?.payment_status,
              )}`}
            >
              {statusLabel(order?.payment_status, copy)}
            </strong>
          </div>
          <div>
            <span>{copy.orderStatus}</span>
            <strong>{statusLabel(order?.order_status, copy)}</strong>
          </div>
        </section>

        <div className="sf-order-confirmation__layout">
          <div className="sf-order-confirmation__main">
            <section className="sf-order-confirmation__details">
              <div>
                <span>{copy.customer}</span>
                <strong>{order?.customer_name || "—"}</strong>
              </div>
              <div>
                <span>{copy.deliveryCity}</span>
                <strong>{order?.shipping_city || "—"}</strong>
              </div>
              <div>
                <span>{copy.deliveryMethod}</span>
                <strong>{localizedDeliveryName(order, language)}</strong>
              </div>
            </section>

            <section className="sf-order-confirmation__items">
              <div className="sf-order-confirmation__section-heading">
                <h2>{copy.itemsTitle}</h2>
                <span>{itemCount}</span>
              </div>

              <div className="sf-order-confirmation__items-head" aria-hidden="true">
                <span>{copy.item}</span>
                <span>{copy.quantity}</span>
                <span>{copy.unitPrice}</span>
                <span>{copy.lineTotal}</span>
              </div>

              <div className="sf-order-confirmation__item-list">
                {items.map((item) => {
                  const productName =
                    localizedSnapshot(item, "product_name", language) ||
                    item?.product_name ||
                    "Product";
                  const colorName =
                    localizedSnapshot(item, "color_name", language) ||
                    item?.color ||
                    "";
                  const variantLabel = [colorName, item?.size_snapshot || item?.size]
                    .filter(Boolean)
                    .join(" / ");

                  return (
                    <article
                      className="sf-order-confirmation__item"
                      key={item.id || `${item.variant_id}-${productName}`}
                    >
                      <div className="sf-order-confirmation__item-copy">
                        <h3>{productName}</h3>
                        {variantLabel ? <p>{variantLabel}</p> : null}
                      </div>
                      <span className="sf-order-confirmation__item-quantity">
                        {Number(item.quantity || 0)}
                      </span>
                      <span>{formatMoney(item.unit_price, currency)}</span>
                      <strong>{formatMoney(item.line_total, currency)}</strong>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>

          <aside className="sf-order-confirmation__summary">
            <h2>{copy.summaryTitle}</h2>

            <dl>
              <div>
                <dt>{copy.subtotal}</dt>
                <dd>{formatMoney(order?.subtotal_amount, currency)}</dd>
              </div>
              <div>
                <dt>{copy.delivery}</dt>
                <dd>
                  {deliveryAmount === 0
                    ? copy.free
                    : formatMoney(deliveryAmount, currency)}
                </dd>
              </div>
              {Number(order?.discount_amount || 0) > 0 ? (
                <div>
                  <dt>{copy.discount}</dt>
                  <dd>-{formatMoney(order.discount_amount, currency)}</dd>
                </div>
              ) : null}
              <div className="sf-order-confirmation__summary-total">
                <dt>{copy.total}</dt>
                <dd>{formatMoney(order?.total_amount, currency)}</dd>
              </div>
            </dl>

            {order?.payment?.provider_payment_id ? (
              <div className="sf-order-confirmation__payment-reference">
                <span>{copy.paymentReference}</span>
                <strong>{order.payment.provider_payment_id}</strong>
              </div>
            ) : null}

            <p className="sf-order-confirmation__note">{copy.note}</p>

            <Link
              className="sf-button sf-button--primary sf-order-confirmation__continue"
              to="/products"
            >
              {copy.continueShopping}
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
