const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const validateRequest = require("../../shared/validationMiddleware");
const deliveryOptionsController = require("./deliveryOptions.controller");
const {
  validateDeliveryOptionId,
  validateCreateDeliveryOption,
  validateUpdateDeliveryOption,
} = require("./deliveryOptions.validation");

const publicRouter = express.Router();
const adminRouter = express.Router();

publicRouter.get("/", deliveryOptionsController.getPublicDeliveryOptions);

adminRouter.use(protectAdmin);

adminRouter.get("/", deliveryOptionsController.getAdminDeliveryOptions);

adminRouter.post(
  "/",
  validateCreateDeliveryOption,
  validateRequest,
  deliveryOptionsController.createAdminDeliveryOption,
);

adminRouter.get(
  "/:id",
  validateDeliveryOptionId,
  validateRequest,
  deliveryOptionsController.getAdminDeliveryOptionById,
);

adminRouter.patch(
  "/:id",
  validateUpdateDeliveryOption,
  validateRequest,
  deliveryOptionsController.updateAdminDeliveryOption,
);

adminRouter.delete(
  "/:id",
  validateDeliveryOptionId,
  validateRequest,
  deliveryOptionsController.deleteAdminDeliveryOption,
);

module.exports = {
  publicRouter,
  adminRouter,
};
