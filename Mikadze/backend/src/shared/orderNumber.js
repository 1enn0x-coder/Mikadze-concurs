const crypto = require("crypto");

function pad(value) {
  return String(value).padStart(2, "0");
}

function buildOrderNumber(date = new Date()) {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();

  return `MKD-${year}${month}${day}-${randomPart}`;
}

function isValidOrderNumber(orderNumber) {
  if (typeof orderNumber !== "string") {
    return false;
  }

  return /^MKD-\d{8}-[A-F0-9]{8}$/.test(orderNumber);
}

module.exports = {
  buildOrderNumber,
  isValidOrderNumber,
};
