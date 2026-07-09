const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const { adminUploadLimiter } = require("../../shared/rateLimiters");
const { uploadProductImage } = require("./uploads.middleware");

const {
  uploadAdminProductImage,
  deleteUploadedFileIfRequestFailed,
} = require("./uploads.controller");

const router = express.Router();

router.post(
  "/product-image",
  protectAdmin,
  adminUploadLimiter,
  uploadProductImage.single("image"),
  uploadAdminProductImage,
  deleteUploadedFileIfRequestFailed,
);

module.exports = router;
