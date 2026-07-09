import { useEffect, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { getPaymentStatus } from "../api";
import { useI18n } from "../i18n/I18nProvider";

function providerLabel(provider, t) {
  if (provider === "bog") return t("paymentReturn.providerBog");
  if (provider === "tbc") return t("paymentReturn.providerTbc");
  return t("paymentReturn.providerFallback");
}

function statusLabel(status, t) {
  const normalizedStatus = String(status || "").toLowerCase();

  const statusMap = {
    paid: "paymentReturn.statusPaid",
    pending: "paymentReturn.statusPending",
    failed: "paymentReturn.statusFailed",
    cancelled: "paymentReturn.statusCancelled",
    canceled: "paymentReturn.statusCanceled",
  };

  const key = statusMap[normalizedStatus];

  if (key) {
    return t(key);
  }

  return t("paymentReturn.statusUnknown");
}

function PaymentShell({ children, role, ariaLive }) {
  return (
    <section style={{ minHeight: "70vh", background: "#000", color: "#fff" }}>
      <div className="container py-5">
        <div
          className="mx-auto p-4 p-lg-5"
          style={{
            maxWidth: "760px",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: "24px",
            background: "rgba(255,255,255,0.03)",
          }}
          role={role}
          aria-live={ariaLive}
        >
          {children}
        </div>
      </div>
    </section>
  );
}

function PaymentDetails({ result, t }) {
  return (
    <div
      className="p-3 mb-4"
      style={{
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: "18px",
        background: "rgba(255,255,255,0.02)",
      }}
    >
      <p className="mb-2 text-white-50">
        {t("paymentReturn.orderId")}:{" "}
        <span className="text-white">#{result.orderId}</span>
      </p>

      <p className="mb-2 text-white-50">
        {t("paymentReturn.paymentId")}:{" "}
        <span className="text-white">{result.paymentId}</span>
      </p>

      <p className="mb-0 text-white-50">
        {t("paymentReturn.status")}:{" "}
        <span className="text-white">
          {statusLabel(result.paymentStatus, t)}
        </span>
      </p>
    </div>
  );
}

export default function PaymentReturn() {
  const { t } = useI18n();

  const [searchParams] = useSearchParams();
  const paymentId = searchParams.get("paymentId");

  const outletContext = useOutletContext() || {};
  const { setCart = () => {} } = outletContext;

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const checkStatus = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getPaymentStatus(paymentId);
        setResult(data);

        if (data.paymentStatus === "paid") {
          setCart([]);
        }
      } catch (err) {
        setError(err.message || t("paymentReturn.failedToVerify"));
      } finally {
        setLoading(false);
      }
    };

    if (paymentId) {
      checkStatus();
    } else {
      setError(t("paymentReturn.missingPaymentId"));
      setLoading(false);
    }
  }, [paymentId, setCart, t]);

  if (loading) {
    return (
      <PaymentShell role="status" ariaLive="polite">
        <p className="text-uppercase small text-white-50 mb-2">
          {t("paymentReturn.loadingEyebrow")}
        </p>

        <h1 className="mb-3">{t("paymentReturn.loadingTitle")}</h1>

        <p className="text-white-50 mb-0">{t("paymentReturn.loadingText")}</p>
      </PaymentShell>
    );
  }

  if (error) {
    return (
      <PaymentShell role="alert">
        <p className="text-uppercase small text-white-50 mb-2">
          {t("paymentReturn.errorEyebrow")}
        </p>

        <h1 className="mb-3">{t("paymentReturn.errorTitle")}</h1>

        <p className="text-white-50 mb-4">{error}</p>

        <div className="d-flex flex-column flex-sm-row gap-2">
          <Link to="/checkout" className="btn btn-light">
            {t("paymentReturn.backToCheckout")}
          </Link>

          <Link to="/products" className="btn btn-outline-light">
            {t("paymentReturn.continueShopping")}
          </Link>
        </div>
      </PaymentShell>
    );
  }

  if (!result) {
    return null;
  }

  const bankName = providerLabel(result.provider, t);

  if (result.paymentStatus === "paid") {
    return (
      <PaymentShell>
        <p className="text-uppercase small text-white-50 mb-2">
          {t("paymentReturn.successEyebrow")}
        </p>

        <h1 className="mb-3">{t("paymentReturn.successTitle")}</h1>

        <p className="text-white-50 mb-4">
          {t("paymentReturn.successText", { bankName })}
        </p>

        <PaymentDetails result={result} t={t} />

        <div className="d-flex flex-column flex-sm-row gap-2">
          <Link
            to={`/order-confirmation/${
              result.orderId
            }?paymentId=${encodeURIComponent(result.paymentId)}`}
            className="btn btn-light"
          >
            {t("paymentReturn.viewOrderConfirmation")}
          </Link>

          <Link to="/products" className="btn btn-outline-light">
            {t("paymentReturn.continueShopping")}
          </Link>
        </div>
      </PaymentShell>
    );
  }

  if (result.paymentStatus === "pending") {
    return (
      <PaymentShell>
        <p className="text-uppercase small text-white-50 mb-2">
          {t("paymentReturn.pendingEyebrow")}
        </p>

        <h1 className="mb-3">{t("paymentReturn.pendingTitle")}</h1>

        <p className="text-white-50 mb-4">
          {t("paymentReturn.pendingText", { bankName })}
        </p>

        <div className="d-flex flex-column flex-sm-row gap-2">
          <Link to="/checkout" className="btn btn-light">
            {t("paymentReturn.backToCheckout")}
          </Link>

          <Link to="/products" className="btn btn-outline-light">
            {t("paymentReturn.continueShopping")}
          </Link>
        </div>
      </PaymentShell>
    );
  }

  return (
    <PaymentShell>
      <p className="text-uppercase small text-white-50 mb-2">
        {t("paymentReturn.failedEyebrow")}
      </p>

      <h1 className="mb-3">{t("paymentReturn.failedTitle")}</h1>

      <p className="text-white-50 mb-4">{t("paymentReturn.failedText")}</p>

      <PaymentDetails result={result} t={t} />

      <div className="d-flex flex-column flex-sm-row gap-2">
        <Link to="/checkout" className="btn btn-light">
          {t("paymentReturn.backToCheckout")}
        </Link>

        <Link to="/products" className="btn btn-outline-light">
          {t("paymentReturn.continueShopping")}
        </Link>
      </div>
    </PaymentShell>
  );
}
