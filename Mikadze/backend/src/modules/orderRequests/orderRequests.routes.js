const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const validateRequest = require("../../shared/validationMiddleware");
const orderRequestsController = require("./orderRequests.controller");
const {
  validateCreatePublicOrderRequest,
  validateAdminRequestId,
  validateReviewAdminOrderRequest,
} = require("./orderRequests.validation");
const { orderRequestCreateLimiter } = require("../../shared/rateLimiters");

const publicRouter = express.Router();
const adminRouter = express.Router();

publicRouter.get("/status", orderRequestsController.getPublicStatus);

publicRouter.post(
  "/",
  orderRequestCreateLimiter,
  validateCreatePublicOrderRequest,
  validateRequest,
  orderRequestsController.createPublicOrderRequest,
);

adminRouter.use(protectAdmin);

adminRouter.get("/status", orderRequestsController.getAdminStatus);

adminRouter.patch(
  "/:id/review",
  validateAdminRequestId,
  validateReviewAdminOrderRequest,
  validateRequest,
  orderRequestsController.reviewAdminOrderRequest,
);

module.exports = {
  publicRouter,
  adminRouter,
};
