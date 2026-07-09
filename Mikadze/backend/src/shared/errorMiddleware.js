const multer = require("multer");
const ApiError = require("./ApiError");
const env = require("../config/env");

function errorMiddleware(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.details && { details: error.details }),
    });
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        success: false,
        message: "Image file is too large. Maximum allowed size is 5MB.",
      });
    }

    if (error.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Only one image can be uploaded at a time.",
      });
    }

    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({
        success: false,
        message: "Unexpected file field. Use the file field name 'image'.",
      });
    }

    return res.status(400).json({
      success: false,
      message: "Invalid image upload request.",
    });
  }

  if (
    error?.message ===
      "Only JPG, JPEG, PNG, and WEBP image files are allowed." ||
    error?.message === "Unsupported image file extension."
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  if (error?.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large.",
    });
  }

  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body.",
    });
  }

  if (String(error?.message || "").startsWith("CORS blocked")) {
    return res.status(403).json({
      success: false,
      message: "Origin is not allowed by CORS.",
    });
  }

  console.error("Unhandled server error:", error);

  return res.status(500).json({
    success: false,
    message: "Internal server error",
    ...(env.NODE_ENV !== "production" && {
      error: error.message,
    }),
  });
}

module.exports = errorMiddleware;
