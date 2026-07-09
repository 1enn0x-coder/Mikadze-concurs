import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { completeMockPayment } from "../api";
import { useI18n } from "../i18n/I18nProvider";

function providerLabel(provider, t) {
  if (provider === "bog") return t("mockBank.providerBog");
  if (provider === "tbc") return t("mockBank.providerTbc");
  return t("mockBank.providerFallback");
}

export default function MockBankGateway() {
  const { t } = useI18n();

  const { provider, paymentId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const providerName = providerLabel(provider, t);

  const handleResult = async (status) => {
    try {
      setLoading(true);
      setError("");

      await completeMockPayment({
        paymentId,
        status,
      });

      navigate(`/payment-return?paymentId=${paymentId}`);
    } catch (err) {
      setError(err.message || t("mockBank.failedToComplete"));
      setLoading(false);
    }
  };

  return (
    <section style={{ minHeight: "100vh", background: "#000", color: "#fff" }}>
      <div className="container py-5">
        <div
          className="mx-auto p-4 p-lg-5"
          style={{
            maxWidth: "700px",
            borderRadius: "24px",
            border: "1px solid rgba(255,255,255,0.12)",
            background: "rgba(255,255,255,0.04)",
          }}
        >
          <p className="text-uppercase small text-white-50 mb-2">
            {t("mockBank.eyebrow")}
          </p>

          <h1 className="mb-3">{providerName}</h1>

          <p className="text-white-50 mb-4">{t("mockBank.description")}</p>

          {error ? (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          ) : null}

          <div className="d-grid gap-3">
            <button
              type="button"
              className="btn btn-light btn-lg"
              onClick={() => handleResult("paid")}
              disabled={loading}
            >
              {loading
                ? t("mockBank.processing")
                : t("mockBank.simulateSuccess")}
            </button>

            <button
              type="button"
              className="btn btn-outline-light btn-lg"
              onClick={() => handleResult("failed")}
              disabled={loading}
            >
              {loading
                ? t("mockBank.processing")
                : t("mockBank.simulateFailure")}
            </button>
          </div>

          <p className="mt-4 mb-0 text-white-50 small">
            {t("mockBank.paymentId")}: {paymentId}
          </p>
        </div>
      </div>
    </section>
  );
}
