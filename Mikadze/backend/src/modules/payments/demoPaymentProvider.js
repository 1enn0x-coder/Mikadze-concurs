const crypto = require("crypto");

const env = require("../../config/env");

const DEMO_PROVIDER_NAME = "demo";
const DEMO_PAYMENT_ID_PREFIX = "demo_pay_";
const DEMO_PAYMENT_ID_PATTERN = /^demo_pay_\d{13}_[a-f0-9]{24}$/;

function normalizeAmount(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Demo payment amount must be a positive number.");
  }

  return Number(amount.toFixed(2));
}

function normalizeCurrency(value) {
  const currency = String(value || "GEL")
    .trim()
    .toUpperCase();

  if (!currency) {
    return "GEL";
  }

  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error("Demo payment currency must be a 3-letter code.");
  }

  return currency;
}

function normalizeToken(value) {
  const token = String(value || "").trim();

  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new Error("Demo payment checkout token format is invalid.");
  }

  return token;
}

function getFrontendBaseUrl() {
  const baseUrl = String(
    env.FRONTEND_BASE_URL || "http://localhost:5173",
  ).trim();

  return baseUrl.replace(/\/+$/, "");
}

function createProviderPaymentId() {
  return `${DEMO_PAYMENT_ID_PREFIX}${Date.now()}_${crypto
    .randomBytes(12)
    .toString("hex")}`;
}

function isDemoProviderPaymentId(value) {
  return DEMO_PAYMENT_ID_PATTERN.test(String(value || "").trim());
}

function buildDemoRedirectUrl({ checkoutToken, providerPaymentId }) {
  const token = normalizeToken(checkoutToken);
  const paymentId = String(providerPaymentId || "").trim();

  if (!isDemoProviderPaymentId(paymentId)) {
    throw new Error("Demo payment provider payment id is invalid.");
  }

  const params = new URLSearchParams({
    checkout_token: token,
    payment_id: paymentId,
  });

  return `${getFrontendBaseUrl()}/demo-payment?${params.toString()}`;
}

function createDemoPayment({ checkoutToken, amount, currency = "GEL" }) {
  const token = normalizeToken(checkoutToken);
  const normalizedAmount = normalizeAmount(amount);
  const normalizedCurrency = normalizeCurrency(currency);
  const providerPaymentId = createProviderPaymentId();

  return {
    provider: DEMO_PROVIDER_NAME,
    provider_payment_id: providerPaymentId,
    status: "pending",
    amount: normalizedAmount,
    currency: normalizedCurrency,
    redirect_url: buildDemoRedirectUrl({
      checkoutToken: token,
      providerPaymentId,
    }),
    raw: {
      mode: "demo",
      checkout_token: token,
      created_at: new Date().toISOString(),
    },
  };
}

function normalizeDemoDecision(value) {
  const decision = String(value || "")
    .trim()
    .toLowerCase();

  if (
    ["success", "succeeded", "paid", "approve", "approved"].includes(decision)
  ) {
    return "succeeded";
  }

  if (
    ["decline", "declined", "fail", "failed", "cancel", "cancelled"].includes(
      decision,
    )
  ) {
    return "declined";
  }

  throw new Error("Demo payment decision must be success or decline.");
}

function buildDemoPaymentResult({ providerPaymentId, decision }) {
  const paymentId = String(providerPaymentId || "").trim();

  if (!isDemoProviderPaymentId(paymentId)) {
    throw new Error("Demo payment provider payment id is invalid.");
  }

  const status = normalizeDemoDecision(decision);
  const now = new Date().toISOString();

  return {
    provider: DEMO_PROVIDER_NAME,
    provider_payment_id: paymentId,
    status,
    succeeded_at: status === "succeeded" ? now : null,
    declined_at: status === "declined" ? now : null,
    raw: {
      mode: "demo",
      decision: status,
      decided_at: now,
    },
  };
}

module.exports = {
  DEMO_PROVIDER_NAME,
  DEMO_PAYMENT_ID_PREFIX,
  DEMO_PAYMENT_ID_PATTERN,
  createDemoPayment,
  buildDemoRedirectUrl,
  normalizeDemoDecision,
  buildDemoPaymentResult,
  isDemoProviderPaymentId,
};
