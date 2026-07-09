const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const PRODUCTS_UPLOAD_DIR = path.join(
  __dirname,
  "..",
  "..",
  "..",
  "uploads",
  "products",
);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

fs.mkdirSync(PRODUCTS_UPLOAD_DIR, {
  recursive: true,
});

function getSafeExtension(file) {
  const extension = path.extname(file.originalname || "").toLowerCase();

  if (!ALLOWED_IMAGE_EXTENSIONS.has(extension)) {
    return "";
  }

  return extension === ".jpeg" ? ".jpg" : extension;
}

const storage = multer.diskStorage({
  destination(req, file, callback) {
    callback(null, PRODUCTS_UPLOAD_DIR);
  },

  filename(req, file, callback) {
    const extension = getSafeExtension(file);

    if (!extension) {
      return callback(new Error("Unsupported image file extension."));
    }

    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${extension}`;

    return callback(null, uniqueName);
  },
});

function fileFilter(req, file, callback) {
  const extension = getSafeExtension(file);

  if (!extension) {
    return callback(
      new Error("Only JPG, JPEG, PNG, and WEBP image files are allowed."),
    );
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
    return callback(
      new Error("Only JPG, JPEG, PNG, and WEBP image files are allowed."),
    );
  }

  return callback(null, true);
}

const uploadProductImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

module.exports = {
  uploadProductImage,
  PRODUCTS_UPLOAD_DIR,
};
