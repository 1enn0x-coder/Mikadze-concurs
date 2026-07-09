import { useMemo, useState } from "react";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { apiRequest } from "../lib/api.js";
import "./track-order.css";

const ORDER_NUMBER_PATTERN = /^MKD-\d{8}-[A-F0-9]{8}$/;
const PHONE_PATTERN = /^[+0-9\s().-]+$/;
const STANDARD_STEPS = ["new", "confirmed", "processing", "shipped", "delivered"];

const COPY = {
  en: {
    eyebrow: "ORDER TRACKING",
    title: "Track your order",
    intro:
      "Enter the order number from your confirmation and the phone number used at checkout.",
    orderNumber: "Order number",
    orderNumberPlaceholder: "MKD-20260707-1A2B3C4D",
    phone: "Phone number",
    phonePlaceholder: "+995 5XX XXX XXX",
    submit: "TRACK ORDER",
    tracking: "TRACKING...",
    invalidOrderNumber: "Enter a valid MIKADZE order number.",
    invalidPhone: "Enter the phone number used at checkout.",
    notFound: "Order could not be found with these details.",
    retry: "TRY AGAIN",
    resultEyebrow: "ORDER FOUND",
    statusTitle: "ORDER PROGRESS",
    orderNumberLabel: "Order number",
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
    free: "FREE",
    requestsTitle: "ORDER REQUESTS",
    requestType: "Request",
    requestStatus: "Status",
    requested: "Requested",
    reason: "Customer reason",
    response: "Admin response",
    cancellationRequest: "Cancellation",
    returnRequest: "Return",
    note:
      "Use the same order number and phone number whenever you want to check for updates.",
    trackAnother: "TRACK ANOTHER ORDER",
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
    approved: "Approved",
    rejected: "Rejected",
    cancellation: "Cancellation",
    return: "Return",
    cancelledMessage:
      "This order has been cancelled. The normal delivery progress is no longer active.",
    returnedMessage:
      "This order has been marked as returned after delivery.",
  },
  ka: {
    eyebrow: "შეკვეთის ძიება",
    title: "შეკვეთის თვალყურის დევნება",
    intro:
      "შეიყვანეთ დადასტურებაში მოცემული შეკვეთის ნომერი და ჩექაუთზე გამოყენებული ტელეფონის ნომერი.",
    orderNumber: "შეკვეთის ნომერი",
    orderNumberPlaceholder: "MKD-20260707-1A2B3C4D",
    phone: "ტელეფონის ნომერი",
    phonePlaceholder: "+995 5XX XXX XXX",
    submit: "შეკვეთის მოძიება",
    tracking: "იძებნება...",
    invalidOrderNumber: "შეიყვანეთ სწორი MIKADZE შეკვეთის ნომერი.",
    invalidPhone: "შეიყვანეთ ჩექაუთზე გამოყენებული ტელეფონის ნომერი.",
    notFound: "ამ მონაცემებით შეკვეთა ვერ მოიძებნა.",
    retry: "ხელახლა ცდა",
    resultEyebrow: "შეკვეთა ნაპოვნია",
    statusTitle: "შეკვეთის პროგრესი",
    orderNumberLabel: "შეკვეთის ნომერი",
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
    free: "უფასო",
    requestsTitle: "შეკვეთის მოთხოვნები",
    requestType: "მოთხოვნა",
    requestStatus: "სტატუსი",
    requested: "მოთხოვნის თარიღი",
    reason: "მომხმარებლის მიზეზი",
    response: "ადმინის პასუხი",
    cancellationRequest: "გაუქმება",
    returnRequest: "დაბრუნება",
    note:
      "განახლებების სანახავად ყოველთვის გამოიყენეთ იგივე შეკვეთის ნომერი და ტელეფონი.",
    trackAnother: "სხვა შეკვეთის მოძიება",
    unknown: "უცნობი",
    paid: "გადახდილი",
    pending: "მოლოდინში",
    failed: "წარუმატებელი",
    cancelled: "გაუქმებული",
    refunded: "თანხა დაბრუნებულია",
    new: "ახალი",
    confirmed: "დადასტურებული",
    processing: "მუშავდება",
    shipped: "გაგზავნილი",
    delivered: "მიტანილი",
    returned: "დაბრუნებული",
    approved: "დადასტურებული",
    rejected: "უარყოფილი",
    cancellation: "გაუქმება",
    return: "დაბრუნება",
    cancelledMessage:
      "ეს შეკვეთა გაუქმებულია. მიწოდების ჩვეულებრივი პროგრესი აღარ არის აქტიური.",
    returnedMessage: "ეს შეკვეთა მიტანის შემდეგ დაბრუნებულად არის მონიშნული.",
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
    item?.[key] ||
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

function statusClass(value) {
  const normalized = String(value || "").toLowerCase();

  if (["paid", "delivered", "approved"].includes(normalized)) {
    return "is-positive";
  }

  if (["failed", "cancelled", "rejected", "returned"].includes(normalized)) {
    return "is-negative";
  }

  return "is-neutral";
}

function requestTypeLabel(value, copy) {
  return String(value || "").toLowerCase() === "return"
    ? copy.returnRequest
    : copy.cancellationRequest;
}

function OrderProgress({ orderStatus, copy }) {
  const normalizedStatus = String(orderStatus || "").toLowerCase();

  if (normalizedStatus === "cancelled") {
    return (
      <div className="sf-track-order__terminal-status is-cancelled">
        <strong>{copy.cancelled}</strong>
        <p>{copy.cancelledMessage}</p>
      </div>
    );
  }

  const currentIndex = STANDARD_STEPS.indexOf(normalizedStatus);
  const returned = normalizedStatus === "returned";
  const effectiveIndex = returned ? STANDARD_STEPS.length - 1 : currentIndex;

  return (
    <>
      <ol className="sf-track-order__timeline">
        {STANDARD_STEPS.map((step, index) => {
          const isComplete = effectiveIndex > index;
          const isCurrent = effectiveIndex === index;

          return (
            <li
              className={`${isComplete ? "is-complete" : ""}${
                isCurrent ? " is-current" : ""
              }`}
              key={step}
            >
              <span className="sf-track-order__timeline-dot" aria-hidden="true" />
              <strong>{statusLabel(step, copy)}</strong>
            </li>
          );
        })}
      </ol>

      {returned ? (
        <div className="sf-track-order__terminal-status is-returned">
          <strong>{copy.returned}</strong>
          <p>{copy.returnedMessage}</p>
        </div>
      ) : null}
    </>
  );
}

export default function TrackOrder() {
  const { language } = useI18n();
  const copy = COPY[language] || COPY.en;

  const [form, setForm] = useState({
    orderNumber: "",
    phone: "",
  });
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  const items = useMemo(
    () => (Array.isArray(order?.items) ? order.items : []),
    [order],
  );
  const requests = useMemo(
    () => (Array.isArray(order?.requests) ? order.requests : []),
    [order],
  );

  const currency = order?.currency || order?.payment?.currency || "GEL";
  const deliveryAmount = Number(
    order?.delivery?.price_gel ??
      order?.delivery_price_gel ??
      order?.shipping_amount ??
      0,
  );

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: field === "orderNumber" ? value.toUpperCase() : value,
    }));

    if (error) {
      setError("");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const orderNumber = form.orderNumber.trim().toUpperCase();
    const phone = form.phone.trim();

    if (!ORDER_NUMBER_PATTERN.test(orderNumber)) {
      setError(copy.invalidOrderNumber);
      setStatus("error");
      setOrder(null);
      return;
    }

    if (
      phone.length < 5 ||
      phone.length > 60 ||
      !PHONE_PATTERN.test(phone)
    ) {
      setError(copy.invalidPhone);
      setStatus("error");
      setOrder(null);
      return;
    }

    setStatus("loading");
    setError("");

    try {
      const data = await apiRequest("/orders/track", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order_number: orderNumber,
          customer_phone: phone,
        }),
      });

      setOrder(data?.order || null);
      setStatus("success");
    } catch (requestError) {
      setOrder(null);
      setError(requestError?.message || copy.notFound);
      setStatus("error");
    }
  }

  function resetTracking() {
    setOrder(null);
    setStatus("idle");
    setError("");
    setForm({ orderNumber: "", phone: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="sf-track-order sf-page">
      <div className="sf-container">
        <header className="sf-track-order__hero">
          <p className="sf-track-order__eyebrow">{copy.eyebrow}</p>
          <h1>{copy.title}</h1>
          <p className="sf-track-order__intro">{copy.intro}</p>
        </header>

        <form className="sf-track-order__form" onSubmit={handleSubmit} noValidate>
          <label className="sf-track-order__field">
            <span>{copy.orderNumber}</span>
            <input
              type="text"
              value={form.orderNumber}
              placeholder={copy.orderNumberPlaceholder}
              maxLength={21}
              autoComplete="off"
              spellCheck="false"
              onChange={(event) => updateField("orderNumber", event.target.value)}
            />
          </label>

          <label className="sf-track-order__field">
            <span>{copy.phone}</span>
            <input
              type="tel"
              value={form.phone}
              placeholder={copy.phonePlaceholder}
              maxLength={60}
              autoComplete="tel"
              onChange={(event) => updateField("phone", event.target.value)}
            />
          </label>

          <button
            className="sf-button sf-button--primary sf-track-order__submit"
            type="submit"
            disabled={status === "loading"}
          >
            {status === "loading" ? copy.tracking : copy.submit}
          </button>
        </form>

        {error ? (
          <div className="sf-track-order__error" role="alert">
            <p>{error}</p>
            {status === "error" ? (
              <button type="button" onClick={() => setError("")}>
                {copy.retry}
              </button>
            ) : null}
          </div>
        ) : null}

        {status === "success" && order ? (
          <section className="sf-track-order__result" aria-live="polite">
            <div className="sf-track-order__result-head">
              <div>
                <p className="sf-track-order__eyebrow">{copy.resultEyebrow}</p>
                <h2>{order.order_number}</h2>
              </div>

              <button
                className="sf-track-order__track-another"
                type="button"
                onClick={resetTracking}
              >
                {copy.trackAnother}
              </button>
            </div>

            <div className="sf-track-order__meta">
              <div>
                <span>{copy.orderNumberLabel}</span>
                <strong>{order.order_number || "—"}</strong>
              </div>
              <div>
                <span>{copy.placed}</span>
                <strong>{formatDate(order.created_at, language)}</strong>
              </div>
              <div>
                <span>{copy.payment}</span>
                <strong
                  className={`sf-track-order__status ${statusClass(
                    order.payment_status,
                  )}`}
                >
                  {statusLabel(order.payment_status, copy)}
                </strong>
              </div>
              <div>
                <span>{copy.orderStatus}</span>
                <strong
                  className={`sf-track-order__status ${statusClass(
                    order.order_status,
                  )}`}
                >
                  {statusLabel(order.order_status, copy)}
                </strong>
              </div>
            </div>

            <section className="sf-track-order__progress">
              <h2>{copy.statusTitle}</h2>
              <OrderProgress orderStatus={order.order_status} copy={copy} />
            </section>

            <div className="sf-track-order__layout">
              <div className="sf-track-order__main">
                <div className="sf-track-order__details">
                  <div>
                    <span>{copy.customer}</span>
                    <strong>{order.customer_name || "—"}</strong>
                  </div>
                  <div>
                    <span>{copy.deliveryCity}</span>
                    <strong>{order.shipping_city || "—"}</strong>
                  </div>
                  <div>
                    <span>{copy.deliveryMethod}</span>
                    <strong>{localizedDeliveryName(order, language)}</strong>
                  </div>
                </div>

                <section className="sf-track-order__items">
                  <div className="sf-track-order__section-heading">
                    <h2>{copy.itemsTitle}</h2>
                    <span>{items.length}</span>
                  </div>

                  <div className="sf-track-order__items-head" aria-hidden="true">
                    <span>{copy.item}</span>
                    <span>{copy.quantity}</span>
                    <span>{copy.unitPrice}</span>
                    <span>{copy.lineTotal}</span>
                  </div>

                  {items.map((item) => {
                    const name =
                      localizedSnapshot(item, "product_name", language) ||
                      item.product_name ||
                      copy.unknown;
                    const color =
                      localizedSnapshot(item, "color_name", language) ||
                      item.color ||
                      "";
                    const variant = [color, item.size_snapshot || item.size]
                      .filter(Boolean)
                      .join(" / ");

                    return (
                      <article className="sf-track-order__item" key={item.id}>
                        <div className="sf-track-order__item-copy">
                          <h3>{name}</h3>
                          {variant ? <p>{variant}</p> : null}
                        </div>
                        <span>{Number(item.quantity || 0)}</span>
                        <span>{formatMoney(item.unit_price, currency)}</span>
                        <strong>{formatMoney(item.line_total, currency)}</strong>
                      </article>
                    );
                  })}
                </section>

                {requests.length > 0 ? (
                  <section className="sf-track-order__requests">
                    <div className="sf-track-order__section-heading">
                      <h2>{copy.requestsTitle}</h2>
                      <span>{requests.length}</span>
                    </div>

                    <div className="sf-track-order__request-list">
                      {requests.map((request) => (
                        <article className="sf-track-order__request" key={request.id}>
                          <div className="sf-track-order__request-meta">
                            <div>
                              <span>{copy.requestType}</span>
                              <strong>
                                {requestTypeLabel(request.request_type, copy)}
                              </strong>
                            </div>
                            <div>
                              <span>{copy.requestStatus}</span>
                              <strong
                                className={`sf-track-order__status ${statusClass(
                                  request.status,
                                )}`}
                              >
                                {statusLabel(request.status, copy)}
                              </strong>
                            </div>
                            <div>
                              <span>{copy.requested}</span>
                              <strong>
                                {formatDate(request.requested_at, language)}
                              </strong>
                            </div>
                          </div>

                          {request.customer_reason ? (
                            <div className="sf-track-order__request-copy">
                              <span>{copy.reason}</span>
                              <p>{request.customer_reason}</p>
                            </div>
                          ) : null}

                          {request.admin_response ? (
                            <div className="sf-track-order__request-copy">
                              <span>{copy.response}</span>
                              <p>{request.admin_response}</p>
                            </div>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  </section>
                ) : null}
              </div>

              <aside className="sf-track-order__summary">
                <h2>{copy.summaryTitle}</h2>

                <dl>
                  <div>
                    <dt>{copy.subtotal}</dt>
                    <dd>{formatMoney(order.subtotal_amount, currency)}</dd>
                  </div>
                  <div>
                    <dt>{copy.delivery}</dt>
                    <dd>
                      {deliveryAmount > 0
                        ? formatMoney(deliveryAmount, currency)
                        : copy.free}
                    </dd>
                  </div>
                  {Number(order.discount_amount || 0) > 0 ? (
                    <div>
                      <dt>{copy.discount}</dt>
                      <dd>-{formatMoney(order.discount_amount, currency)}</dd>
                    </div>
                  ) : null}
                </dl>

                <div className="sf-track-order__summary-total">
                  <span>{copy.total}</span>
                  <strong>{formatMoney(order.total_amount, currency)}</strong>
                </div>

                <p className="sf-track-order__note">{copy.note}</p>
              </aside>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
