const { body, param } = require("express-validator");

const validateCreatePublicOrderRequest = [
  body("order_token")
    .trim()
    .notEmpty()
    .withMessage("Order token is required.")
    .bail()
    .isLength({ min: 64, max: 64 })
    .withMessage("Order token format is invalid.")
    .bail()
    .matches(/^[a-f0-9]{64}$/)
    .withMessage("Order token format is invalid."),

  body("request_type")
    .trim()
    .notEmpty()
    .withMessage("Request type is required.")
    .bail()
    .isIn(["cancellation", "return"])
    .withMessage("Request type must be cancellation or return."),

  body("customer_reason")
    .trim()
    .notEmpty()
    .withMessage("Request reason is required.")
    .bail()
    .isLength({ min: 5, max: 1000 })
    .withMessage("Request reason must be between 5 and 1000 characters."),
];

const validateAdminRequestId = [
  param("id")
    .isInt({ min: 1 })
    .withMessage("Request ID must be a positive number.")
    .toInt(),
];

const validateReviewAdminOrderRequest = [
  body("status")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isIn(["approved", "rejected"])
    .withMessage("Status must be approved or rejected."),

  body("review_status")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isIn(["approved", "rejected"])
    .withMessage("Review status must be approved or rejected."),

  body("admin_response")
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Admin response must be 1000 characters or less."),

  body().custom((bodyValue) => {
    if (!bodyValue.status && !bodyValue.review_status) {
      throw new Error("status is required.");
    }

    if (
      (bodyValue.status === "rejected" ||
        bodyValue.review_status === "rejected") &&
      !String(bodyValue.admin_response || "").trim()
    ) {
      throw new Error("admin_response is required when rejecting a request.");
    }

    return true;
  }),
];

module.exports = {
  validateCreatePublicOrderRequest,
  validateAdminRequestId,
  validateReviewAdminOrderRequest,
};
