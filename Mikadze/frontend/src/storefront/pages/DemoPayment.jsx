import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useI18n } from "../../i18n/I18nProvider.jsx";
import { apiRequest } from "../lib/api.js";
import "./demo-payment.css";

const CART_STORAGE_KEY = "mikadze-cart";
const CHECKOUT_TOKEN_PATTERN = /^[a-f0-9]{64}$/;
const PAYMENT_ID_PATTERN = /^demo_pay_\d{13}_[a-f0-9]{24}$/;

const COPY = {
  en: {
    eyebrow: "PAYMENT",
    title: "Complete your payment",
    intro: "Choose a payment result below to continue the checkout flow.",
    demoBadge: "TEST MODE",
    amount: "Amount",
    provider: "Provider",
    providerName: "Test Provider",
    status: "Status",
    reference: "Payment reference",
    approve: "APPROVE PAYMENT",
    decline: "DECLINE PAYMENT",
    processing: "PROCESSING...",
    pendingNote:
      "Approval creates the paid order. Decline releases the reserved stock.",
    loadError: "Payment details could not be loaded.",
    invalidLink: "This payment link is invalid or incomplete.",
    retry: "TRY AGAIN",
    backCheckout: "BACK TO CHECKOUT",
    backCart: "BACK TO CART",
    declinedTitle: "Payment declined",
    declinedBody:
      "The reserved stock was released. Your cart is still available, so you can start a new checkout.",
    expiredTitle: "Payment expired",
    expiredBody:
      "This checkout can no longer be paid. Return to checkout to create a new session.",
    succeededTitle: "Payment already successful",
    succeededBody:
      "The order already exists. Continue to its confirmation page.",
    continueConfirmation: "CONTINUE TO CONFIRMATION",
    failedAction: "The payment action could not be completed.",
    missingConfirmation:
      "Payment succeeded, but the order confirmation token was not returned.",
    pending: "Pending",
    succeeded: "Succeeded",
    declined: "Declined",
    expired: "Expired",
    failed: "Failed",
    cancelled: "Cancelled",
    unknown: "Unknown",
  },

  ka: {
    eyebrow: "გადახდა",
    title: "დაასრულეთ გადახდა",
    intro: "აირჩიეთ გადახდის შედეგი შეკვეთის პროცესის გასაგრძელებლად.",
    demoBadge: "სატესტო რეჟიმი",
    amount: "თანხა",
    provider: "პროვაიდერი",
    providerName: "სატესტო პროვაიდერი",
    status: "სტატუსი",
    reference: "გადახდის რეფერენსი",
    approve: "გადახდის დადასტურება",
    decline: "გადახდის უარყოფა",
    processing: "მუშავდება...",
    pendingNote:
      "დადასტურება ქმნის გადახდილ შეკვეთას. უარყოფა ათავისუფლებს დაჯავშნილ მარაგს.",
    loadError: "გადახდის დეტალების ჩატვირთვა ვერ მოხერხდა.",
    invalidLink: "გადახდის ბმული არასწორია ან არასრულია.",
    retry: "ხელახლა ცდა",
    backCheckout: "ჩექაუთზე დაბრუნება",
    backCart: "კალათაში დაბრუნება",
    declinedTitle: "გადახდა უარყოფილია",
    declinedBody:
      "დაჯავშნილი მარაგი გათავისუფლდა. კალათა შენარჩუნებულია და შეგიძლიათ ახალი ჩექაუთის დაწყება.",
    expiredTitle: "გადახდის ვადა ამოიწურა",
    expiredBody:
      "ამ ჩექაუთის გადახდა აღარ შეიძლება. დაბრუნდით ჩექაუთზე ახალი სესიის შესაქმნელად.",
    succeededTitle: "გადახდა უკვე წარმატებულია",
    succeededBody: "შეკვეთა უკვე შექმნილია. გააგრძელეთ დადასტურების გვერდზე.",
    continueConfirmation: "დადასტურებაზე გადასვლა",
    failedAction: "გადახდის მოქმედება ვერ შესრულდა.",
    missingConfirmation:
      "გადახდა წარმატებულია, მაგრამ შეკვეთის დადასტურების ტოკენი არ დაბრუნდა.",
    pending: "მოლოდინში",
    succeeded: "წარმატებული",
    declined: "უარყოფილი",
    expired: "ვადაგასული",
    failed: "წარუმატებელი",
    cancelled: "გაუქმებული",
    unknown: "უცნობი",
  },
};

function formatMoney(amount, currency = "GEL") {
  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount)) {
    return "—";
  }

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(numericAmount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numericAmount);

  return String(currency || "GEL").toUpperCase() === "GEL"
    ? `₾${formatted}`
    : `${formatted} ${String(currency || "").toUpperCase()}`;
}

function clearPaidCart() {
  localStorage.removeItem(CART_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent("mikadze:cart-updated", { detail: [] }));
}

function statusLabel(status, copy) {
  return copy[status] || copy.unknown;
}

function maskReference(value) {
  const reference = String(value || "");

  if (reference.length <= 24) {
    return reference || "—";
  }

  return `${reference.slice(0, 17)}…${reference.slice(-8)}`;
}

export default function DemoPayment() {
  const { language } = useI18n();
  const copy = COPY[language] || COPY.en;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const checkoutToken = String(searchParams.get("checkout_token") || "")
    .trim()
    .toLowerCase();
  const paymentId = String(searchParams.get("payment_id") || "").trim();

  const linkIsValid =
    CHECKOUT_TOKEN_PATTERN.test(checkoutToken) &&
    PAYMENT_ID_PATTERN.test(paymentId);

  const [paymentAttempt, setPaymentAttempt] = useState(null);
  const [loadStatus, setLoadStatus] = useState(
    linkIsValid ? "loading" : "invalid",
  );
  const [action, setAction] = useState("");
  const [error, setError] = useState("");

  const paymentStatus = String(paymentAttempt?.status || "").toLowerCase();
  const isPending = paymentStatus === "pending";

  const amountLabel = useMemo(
    () => formatMoney(paymentAttempt?.amount, paymentAttempt?.currency),
    [paymentAttempt],
  );

  const loadPayment = async (signal) => {
    if (!linkIsValid) {
      setLoadStatus("invalid");
      return;
    }

    setLoadStatus("loading");
    setError("");

    try {
      const data = await apiRequest(`/payments/${paymentId}`, { signal });
      setPaymentAttempt(data?.payment_attempt || null);
      setLoadStatus("success");
    } catch (requestError) {
      if (requestError?.name === "AbortError") {
        return;
      }

      setError(requestError?.message || copy.loadError);
      setLoadStatus("error");
    }
  };

  useEffect(() => {
    if (!linkIsValid) {
      return undefined;
    }

    const controller = new AbortController();

    apiRequest(`/payments/${paymentId}`, { signal: controller.signal })
      .then((data) => {
        setPaymentAttempt(data?.payment_attempt || null);
        setLoadStatus("success");
      })
      .catch((requestError) => {
        if (requestError?.name === "AbortError") {
          return;
        }

        setError(requestError?.message || copy.loadError);
        setLoadStatus("error");
      });

    return () => controller.abort();
  }, [copy.loadError, linkIsValid, paymentId]);

  const refreshPaymentAttempt = async () => {
    try {
      const data = await apiRequest(`/payments/${paymentId}`);
      setPaymentAttempt(data?.payment_attempt || null);
    } catch {
      // Keep the original action error visible if the refresh also fails.
    }
  };

  const continueToConfirmation = async () => {
    setAction("success");
    setError("");

    try {
      const data = await apiRequest("/payments/demo/success", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider_payment_id: paymentId }),
      });

      const publicToken = String(data?.order?.public_token || "").trim();

      if (!CHECKOUT_TOKEN_PATTERN.test(publicToken)) {
        throw new Error(copy.missingConfirmation);
      }

      clearPaidCart();
      navigate(`/order-confirmation/${publicToken}`, { replace: true });
    } catch (requestError) {
      setError(requestError?.message || copy.failedAction);
      await refreshPaymentAttempt();
      setAction("");
    }
  };

  const handleDecision = async (decision) => {
    if (action || !isPending) {
      return;
    }

    setAction(decision);
    setError("");

    try {
      if (decision === "success") {
        const data = await apiRequest("/payments/demo/success", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider_payment_id: paymentId }),
        });

        const publicToken = String(data?.order?.public_token || "").trim();

        if (!CHECKOUT_TOKEN_PATTERN.test(publicToken)) {
          throw new Error(copy.missingConfirmation);
        }

        clearPaidCart();
        navigate(`/order-confirmation/${publicToken}`, { replace: true });
        return;
      }

      const data = await apiRequest("/payments/demo/decline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider_payment_id: paymentId }),
      });

      setPaymentAttempt(data?.payment_attempt || paymentAttempt);
      setAction("");
    } catch (requestError) {
      setError(requestError?.message || copy.failedAction);
      await refreshPaymentAttempt();
      setAction("");
    }
  };

  if (loadStatus === "invalid") {
    return (
      <main className="sf-demo-payment sf-page">
        <div className="sf-container sf-demo-payment__state">
          <p className="sf-demo-payment__eyebrow">{copy.eyebrow}</p>
          <h1 className="sf-demo-payment__state-title">{copy.invalidLink}</h1>
          <div className="sf-demo-payment__state-actions">
            <Link className="sf-button sf-button--primary" to="/checkout">
              {copy.backCheckout}
            </Link>
            <Link className="sf-demo-payment__text-link" to="/cart">
              {copy.backCart}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (loadStatus === "loading") {
    return (
      <main className="sf-demo-payment sf-page">
        <div
          className="sf-container sf-demo-payment__loading"
          aria-live="polite"
        >
          <span className="sf-demo-payment__loader" aria-hidden="true" />
          <p>{copy.processing}</p>
        </div>
      </main>
    );
  }

  if (loadStatus === "error") {
    return (
      <main className="sf-demo-payment sf-page">
        <div className="sf-container sf-demo-payment__state">
          <p className="sf-demo-payment__eyebrow">{copy.eyebrow}</p>
          <h1 className="sf-demo-payment__state-title">{copy.loadError}</h1>
          {error ? (
            <p className="sf-demo-payment__state-copy">{error}</p>
          ) : null}
          <button
            className="sf-button sf-button--primary"
            type="button"
            onClick={() => loadPayment()}
          >
            {copy.retry}
          </button>
        </div>
      </main>
    );
  }

  const terminalState = ["declined", "expired"].includes(paymentStatus);

  return (
    <main className="sf-demo-payment sf-page">
      <div className="sf-container sf-demo-payment__container">
        <section
          className="sf-demo-payment__panel"
          aria-labelledby="demo-payment-title"
        >
          <div className="sf-demo-payment__header">
            <div>
              <p className="sf-demo-payment__eyebrow">{copy.eyebrow}</p>
              <h1 className="sf-demo-payment__title" id="demo-payment-title">
                {copy.title}
              </h1>
            </div>
            <span className="sf-demo-payment__badge">{copy.demoBadge}</span>
          </div>

          <p className="sf-demo-payment__intro">{copy.intro}</p>

          <dl className="sf-demo-payment__details">
            <div className="sf-demo-payment__detail-row sf-demo-payment__detail-row--amount">
              <dt>{copy.amount}</dt>
              <dd>{amountLabel}</dd>
            </div>
            <div className="sf-demo-payment__detail-row">
              <dt>{copy.provider}</dt>
              <dd>
                {paymentAttempt?.provider === "demo"
                  ? copy.providerName
                  : String(paymentAttempt?.provider || "—").toUpperCase()}
              </dd>
            </div>
            <div className="sf-demo-payment__detail-row">
              <dt>{copy.status}</dt>
              <dd>
                <span
                  className={`sf-demo-payment__status sf-demo-payment__status--${paymentStatus || "unknown"}`}
                >
                  {statusLabel(paymentStatus, copy)}
                </span>
              </dd>
            </div>
            <div className="sf-demo-payment__detail-row">
              <dt>{copy.reference}</dt>
              <dd className="sf-demo-payment__reference" title={paymentId}>
                {maskReference(paymentId)}
              </dd>
            </div>
          </dl>

          {error ? (
            <div className="sf-demo-payment__error" role="alert">
              {error}
            </div>
          ) : null}

          {isPending ? (
            <div className="sf-demo-payment__decision">
              <p className="sf-demo-payment__decision-note">
                {copy.pendingNote}
              </p>
              <div className="sf-demo-payment__decision-actions">
                <button
                  className="sf-demo-payment__success-button"
                  type="button"
                  disabled={Boolean(action)}
                  onClick={() => handleDecision("success")}
                >
                  {action === "success" ? copy.processing : copy.approve}
                </button>
                <button
                  className="sf-demo-payment__decline-button"
                  type="button"
                  disabled={Boolean(action)}
                  onClick={() => handleDecision("decline")}
                >
                  {action === "decline" ? copy.processing : copy.decline}
                </button>
              </div>
            </div>
          ) : null}

          {paymentStatus === "succeeded" ? (
            <div className="sf-demo-payment__terminal">
              <h2>{copy.succeededTitle}</h2>
              <p>{copy.succeededBody}</p>
              <button
                className="sf-button sf-button--primary"
                type="button"
                disabled={Boolean(action)}
                onClick={continueToConfirmation}
              >
                {action === "success"
                  ? copy.processing
                  : copy.continueConfirmation}
              </button>
            </div>
          ) : null}

          {paymentStatus === "declined" ? (
            <div className="sf-demo-payment__terminal">
              <h2>{copy.declinedTitle}</h2>
              <p>{copy.declinedBody}</p>
              <Link className="sf-button sf-button--primary" to="/checkout">
                {copy.backCheckout}
              </Link>
            </div>
          ) : null}

          {paymentStatus === "expired" ? (
            <div className="sf-demo-payment__terminal">
              <h2>{copy.expiredTitle}</h2>
              <p>{copy.expiredBody}</p>
              <Link className="sf-button sf-button--primary" to="/checkout">
                {copy.backCheckout}
              </Link>
            </div>
          ) : null}

          {!isPending && !terminalState && paymentStatus !== "succeeded" ? (
            <div className="sf-demo-payment__terminal">
              <p>{copy.failedAction}</p>
              <Link className="sf-demo-payment__text-link" to="/checkout">
                {copy.backCheckout}
              </Link>
            </div>
          ) : null}
        </section>

        <aside className="sf-demo-payment__aside" aria-hidden="true">
          <span className="sf-demo-payment__aside-label">MIKADZE</span>
          <strong>
            PAYMENT
            <br />
            SIMULATION
          </strong>
          <span className="sf-demo-payment__aside-line" />
          <span>NO REAL CHARGE</span>
        </aside>
      </div>
    </main>
  );
}
