const dotenv = require("dotenv");

dotenv.config({ quiet: true });

function getRequiredEnv(name) {
  const value = process.env[name];

  if (value === undefined || value === null || String(value).trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return String(value).trim();
}

function getOptionalEnv(name, fallback = "") {
  const value = process.env[name];

  if (value === undefined || value === null || String(value).trim() === "") {
    return fallback;
  }

  return String(value).trim();
}

function getNumberEnv(name, fallback) {
  const rawValue = getOptionalEnv(name, String(fallback));
  const parsedValue = Number(rawValue);

  if (!Number.isFinite(parsedValue)) {
    throw new Error(`Environment variable ${name} must be a valid number.`);
  }

  return parsedValue;
}

function getIntegerEnv(name, fallback) {
  const value = getNumberEnv(name, fallback);

  if (!Number.isInteger(value)) {
    throw new Error(`Environment variable ${name} must be an integer.`);
  }

  return value;
}

function parseCorsOrigins(value) {
  return String(value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const checkoutExpiryMinutes = getIntegerEnv("CHECKOUT_EXPIRY_MINUTES", 15);

if (checkoutExpiryMinutes < 1 || checkoutExpiryMinutes > 120) {
  throw new Error("CHECKOUT_EXPIRY_MINUTES must be between 1 and 120 minutes.");
}

const env = {
  NODE_ENV: getOptionalEnv("NODE_ENV", "development"),
  PORT: getNumberEnv("PORT", 5000),

  DB_HOST: getRequiredEnv("DB_HOST"),
  DB_PORT: getNumberEnv("DB_PORT", 3306),
  DB_USER: getRequiredEnv("DB_USER"),
  DB_PASSWORD: getOptionalEnv("DB_PASSWORD", ""),
  DB_NAME: getRequiredEnv("DB_NAME"),

  JWT_SECRET: getRequiredEnv("JWT_SECRET"),
  JWT_EXPIRES_IN: getOptionalEnv("JWT_EXPIRES_IN", "7d"),

  CORS_ORIGIN: getRequiredEnv("CORS_ORIGIN"),
  FRONTEND_BASE_URL: getRequiredEnv("FRONTEND_BASE_URL"),
  PUBLIC_API_BASE_URL: getOptionalEnv("PUBLIC_API_BASE_URL"),

  PAYMENT_PROVIDER: "demo",
  CHECKOUT_EXPIRY_MINUTES: checkoutExpiryMinutes,
};

if (env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters long.");
}

env.CORS_ORIGINS = parseCorsOrigins(env.CORS_ORIGIN);

if (env.CORS_ORIGINS.length === 0) {
  throw new Error("CORS_ORIGIN must contain at least one allowed origin.");
}

module.exports = env;
