import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { fetchOrderSummary } from "../api";
import { formatMoney } from "../utils/currency";
import { useI18n } from "../i18n/I18nProvider";

function statusLabel(status, t) {
  if (!status) return t("orderConfirmation.statusUnknown");

  const normalizedStatus = String(status).toLowerCase();

  const statusMap = {
    paid: "orderConfirmation.statusPaid",
    pending: "orderConfirmation.statusPending",
    failed: "orderConfirmation.statusFailed",
    cancelled: "orderConfirmation.statusCancelled",
    canceled: "orderConfirmation.statusCanceled",
    processing: "orderConfirmation.statusProcessing",
    completed: "orderConfirmation.statusCompleted",
  };

  const translationKey = statusMap[normalizedStatus];

  if (translationKey) {
    return t(translationKey);
  }

  return String(status).charAt(0).toUpperCase() + String(status).slice(1);
}

function getConfirmationCopy(paymentStatus, t) {
  if (paymentStatus === "paid") {
    return {
      isSuccessful: true,
      eyebrow: t("orderConfirmation.successEyebrow"),
      title: t("orderConfirmation.successTitle"),
      message: t("orderConfirmation.successMessage"),
    };
  }

  return {
    isSuccessful: false,
    eyebrow: t("orderConfirmation.notCompletedEyebrow"),
    title: t("orderConfirmation.notCompletedTitle"),
    message: t("orderConfirmation.notCompletedMessage"),
  };
}

export default function OrderConfirmation() {
  const { t } = useI18n();

  const { orderId } = useParams();
  const [searchParams] = useSearchParams();
  const paymentId = searchParams.get("paymentId");

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOrder = async () => {
      try {
        setLoading(true);
        setError("");

        if (!paymentId) {
          throw new Error(t("orderConfirmation.missingPaymentReference"));
        }

        const data = await fetchOrderSummary(orderId, paymentId);
        setOrder(data);
      } catch (err) {
        setError(err.message || t("orderConfirmation.failedToLoadOrder"));
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      loadOrder();
    } else {
      setError(t("orderConfirmation.missingOrderId"));
      setLoading(false);
    }
  }, [orderId, paymentId, t]);

  if (loading) {
    return (
      <section style={{ minHeight: "70vh", background: "#000", color: "#fff" }}>
        <div className="container py-5">
          <div
            className="mx-auto p-4 p-lg-5"
            style={{
              maxWidth: "900px",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "24px",
              background: "rgba(255,255,255,0.03)",
            }}
            role="status"
            aria-live="polite"
          >
            <p className="text-uppercase small text-white-50 mb-2">
              {t("orderConfirmation.loadingEyebrow")}
            </p>

            <h1 className="mb-3">{t("orderConfirmation.loadingTitle")}</h1>

            <p className="text-white-50 mb-0">
              {t("orderConfirmation.loadingText")}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section style={{ minHeight: "70vh", background: "#000", color: "#fff" }}>
        <div className="container py-5">
          <div
            className="mx-auto p-4 p-lg-5"
            style={{
              maxWidth: "900px",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "24px",
              background: "rgba(255,255,255,0.03)",
            }}
            role="alert"
          >
            <p className="text-uppercase small text-white-50 mb-2">
              {t("orderConfirmation.errorEyebrow")}
            </p>

            <h1 className="mb-3">{t("orderConfirmation.errorTitle")}</h1>

            <p className="text-white-50 mb-4">{error}</p>

            <div className="d-flex flex-column flex-sm-row gap-2">
              <Link to="/products" className="btn btn-light">
                {t("orderConfirmation.backToProducts")}
              </Link>

              <Link to="/checkout" className="btn btn-outline-light">
                {t("orderConfirmation.backToCheckout")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!order) return null;

  const confirmationCopy = getConfirmationCopy(order.payment_status, t);
  const orderItems = Array.isArray(order.items) ? order.items : [];

  const subtotalAmount = Number(order.subtotal_amount || 0);
  const shippingAmount = Number(order.shipping_amount || 0);
  const totalAmount = Number(order.total_amount || 0);

  return (
    <section style={{ minHeight: "70vh", background: "#000", color: "#fff" }}>
      <div className="container py-5">
        <div
          className="mx-auto p-4 p-lg-5"
          style={{
            maxWidth: "960px",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: "24px",
            background: "rgba(255,255,255,0.03)",
          }}
        >
          <div className="mb-4">
            <p className="text-uppercase small text-white-50 mb-2">
              {confirmationCopy.eyebrow}
            </p>

            <h1 className="mb-3">{confirmationCopy.title}</h1>

            <p className="text-white-50 mb-2">
              {t("orderConfirmation.orderIdPrefix")}{" "}
              <strong className="text-white">#{order.id}</strong>
            </p>

            <p className="text-white-50 mb-0">{confirmationCopy.message}</p>
          </div>

          <div className="row g-4">
            <div className="col-12 col-lg-7">
              <div
                className="p-4 h-100"
                style={{
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "20px",
                  background: "rgba(255,255,255,0.02)",
                }}
              >
                <h2 className="h5 mb-3">{t("orderConfirmation.items")}</h2>

                <div className="d-grid gap-3">
                  {orderItems.map((item) => (
                    <div
                      key={item.id}
                      className="d-flex justify-content-between gap-3 pb-3"
                      style={{
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <div>
                        <p className="mb-1 text-white">{item.product_name}</p>

                        <p className="mb-1 text-white-50 small">
                          {item.color} / {item.size}
                        </p>

                        <p className="mb-0 text-white-50 small">
                          {t("orderConfirmation.qty")}: {item.quantity}
                        </p>
                      </div>

                      <div className="text-end">
                        <p className="mb-0 text-white">
                          {formatMoney(item.line_total)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 d-grid gap-2">
                  <div className="d-flex justify-content-between text-white-50">
                    <span>{t("orderConfirmation.subtotal")}</span>
                    <span>{formatMoney(subtotalAmount)}</span>
                  </div>

                  <div className="d-flex justify-content-between text-white-50">
                    <span>{t("orderConfirmation.shipping")}</span>
                    <span>{formatMoney(shippingAmount)}</span>
                  </div>

                  <div className="d-flex justify-content-between text-white fw-semibold">
                    <span>{t("orderConfirmation.total")}</span>
                    <span>{formatMoney(totalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div className="d-grid gap-4">
                <div
                  className="p-4"
                  style={{
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "20px",
                    background: "rgba(255,255,255,0.02)",
                  }}
                >
                  <h2 className="h5 mb-3">
                    {t("orderConfirmation.orderStatusTitle")}
                  </h2>

                  <p className="mb-2 text-white-50">
                    {t("orderConfirmation.paymentStatus")}:{" "}
                    <span className="text-white">
                      {statusLabel(order.payment_status, t)}
                    </span>
                  </p>

                  <p className="mb-2 text-white-50">
                    {t("orderConfirmation.paymentProvider")}:{" "}
                    <span className="text-white text-uppercase">
                      {order.provider || t("orderConfirmation.notAvailable")}
                    </span>
                  </p>

                  <p className="mb-0 text-white-50">
                    {t("orderConfirmation.fulfillmentStatus")}:{" "}
                    <span className="text-white">
                      {statusLabel(order.order_status, t)}
                    </span>
                  </p>
                </div>

                <div
                  className="p-4"
                  style={{
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "20px",
                    background: "rgba(255,255,255,0.02)",
                  }}
                >
                  <h2 className="h5 mb-3">
                    {t("orderConfirmation.deliveryDetails")}
                  </h2>

                  <p className="mb-2 text-white">{order.customer_name}</p>
                  <p className="mb-2 text-white-50">{order.customer_phone}</p>

                  {order.customer_email ? (
                    <p className="mb-2 text-white-50">{order.customer_email}</p>
                  ) : null}

                  <p className="mb-1 text-white-50">{order.shipping_city}</p>
                  <p className="mb-0 text-white-50">{order.shipping_address}</p>

                  {order.notes ? (
                    <>
                      <hr style={{ borderColor: "rgba(255,255,255,0.08)" }} />

                      <p className="mb-1 text-white-50 small">
                        {t("orderConfirmation.orderNotes")}
                      </p>

                      <p className="mb-0 text-white">{order.notes}</p>
                    </>
                  ) : null}
                </div>

                <div className="d-flex flex-column gap-2">
                  <Link to="/products" className="btn btn-light">
                    {t("orderConfirmation.continueShopping")}
                  </Link>

                  {!confirmationCopy.isSuccessful ? (
                    <Link to="/checkout" className="btn btn-outline-light">
                      {t("orderConfirmation.backToCheckout")}
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
