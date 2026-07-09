const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const validateRequest = require("../../shared/validationMiddleware");
const {
  validateStoreSettingsPayload,
} = require("./storeSettings.validation");
const storeSettingsController = require("./storeSettings.controller");

const router = express.Router();

router.get("/store-settings", storeSettingsController.getPublicStoreSettings);

router.get(
  "/admin/store-settings",
  protectAdmin,
  storeSettingsController.getAdminStoreSettings,
);

router.put(
  "/admin/store-settings",
  protectAdmin,
  validateStoreSettingsPayload,
  validateRequest,
  storeSettingsController.updateAdminStoreSettings,
);

module.exports = router;
