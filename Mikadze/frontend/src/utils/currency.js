const STORE_CURRENCY = (
  import.meta.env.VITE_STORE_CURRENCY || "GEL"
).toUpperCase();

const CURRENCY_SYMBOLS = {
  GEL: "₾",
  USD: "$",
  EUR: "€",
};

export function getStoreCurrency() {
  return STORE_CURRENCY;
}

export function formatMoney(value) {
  const amount = Number(value || 0);

  if (!Number.isFinite(amount)) {
    return `0.00 ${CURRENCY_SYMBOLS[STORE_CURRENCY] || STORE_CURRENCY}`;
  }

  const symbol = CURRENCY_SYMBOLS[STORE_CURRENCY] || STORE_CURRENCY;

  if (STORE_CURRENCY === "USD" || STORE_CURRENCY === "EUR") {
    return `${symbol}${amount.toFixed(2)}`;
  }

  return `${amount.toFixed(2)} ${symbol}`;
}

export function formatMoneyForAria(value) {
  const amount = Number(value || 0);

  if (!Number.isFinite(amount)) {
    return `0.00 ${STORE_CURRENCY}`;
  }

  return `${amount.toFixed(2)} ${STORE_CURRENCY}`;
}
