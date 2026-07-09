const crypto = require("crypto");

const DEFAULT_TOKEN_BYTES = 32;
const TOKEN_HEX_LENGTH = DEFAULT_TOKEN_BYTES * 2;

function createPublicToken(bytes = DEFAULT_TOKEN_BYTES) {
  if (!Number.isInteger(bytes) || bytes <= 0) {
    throw new Error("Token byte length must be a positive integer.");
  }

  return crypto.randomBytes(bytes).toString("hex");
}

function isValidPublicToken(token, expectedLength = TOKEN_HEX_LENGTH) {
  if (typeof token !== "string") {
    return false;
  }

  return new RegExp(`^[a-f0-9]{${expectedLength}}$`).test(token);
}

module.exports = {
  createPublicToken,
  isValidPublicToken,
  TOKEN_HEX_LENGTH,
};
