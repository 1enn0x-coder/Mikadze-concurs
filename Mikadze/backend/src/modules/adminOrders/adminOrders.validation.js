const { body, param, query } = require("express-validator");

const ALLOWED_ORDER_STATUSES = [
  "new",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const ALLOWED_PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
];

const ALLOWED_PAYMENT_PROVIDERS = ["demo"];

const validateAdminOrderId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Order ID must be a positive number.")
    .toInt(),
];

const validateAdminOrdersQuery = [
  query("search")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 160 })
    .withMessage("Search text is too long."),

  query("orderStatus")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isIn(ALLOWED_ORDER_STATUSES)
    .withMessage("Invalid order status."),

  query("order_status")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isIn(ALLOWED_ORDER_STATUSES)
    .withMessage("Invalid order status."),

  query("paymentStatus")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isIn(ALLOWED_PAYMENT_STATUSES)
    .withMessage("Invalid payment status."),

  query("payment_status")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isIn(ALLOWED_PAYMENT_STATUSES)
    .withMessage("Invalid payment status."),

  query("provider")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isIn(ALLOWED_PAYMENT_PROVIDERS)
    .withMessage("Invalid payment provider."),

  query("page")
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1, max: 100000 })
    .withMessage("Page must be a positive number.")
    .toInt(),

  query("limit")
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100.")
    .toInt(),
];

const validateAdminOrderStatusPayload = [
  body("order_status")
    .optional()
    .trim()
    .isIn(ALLOWED_ORDER_STATUSES)
    .withMessage("Invalid order status."),

  body("status")
    .optional()
    .trim()
    .isIn(ALLOWED_ORDER_STATUSES)
    .withMessage("Invalid order status."),

  body().custom((bodyValue) => {
    if (!bodyValue.order_status && !bodyValue.status) {
      throw new Error("order_status is required.");
    }

    return true;
  }),
];

module.exports = {
  ALLOWED_ORDER_STATUSES,
  ALLOWED_PAYMENT_STATUSES,
  ALLOWED_PAYMENT_PROVIDERS,
  validateAdminOrderId,
  validateAdminOrdersQuery,
  validateAdminOrderStatusPayload,
};
