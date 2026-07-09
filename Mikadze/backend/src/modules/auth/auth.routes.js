const express = require("express");

const { adminLoginLimiter } = require("../../shared/rateLimiters");
const validateRequest = require("../../shared/validationMiddleware");
const { validateAdminLogin } = require("./auth.validation");
const authController = require("./auth.controller");

const router = express.Router();

router.post(
  "/login",
  adminLoginLimiter,
  validateAdminLogin,
  validateRequest,
  authController.loginAdmin,
);

module.exports = router;
