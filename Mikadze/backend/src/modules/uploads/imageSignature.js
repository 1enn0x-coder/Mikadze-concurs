const path = require("path");

const IMAGE_SIGNATURES = {
  jpeg: {
    mimeType: "image/jpeg",
    extensions: [".jpg", ".jpeg"],
  },
  png: {
    mimeType: "image/png",
    extensions: [".png"],
  },
  webp: {
    mimeType: "image/webp",
    extensions: [".webp"],
  },
};

function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

  if (isJpeg) {
    return "jpeg";
  }

  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  if (isPng) {
    return "png";
  }

  const isWebp =
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  if (isWebp) {
    return "webp";
  }

  return null;
}

function validateImageSignature({ filePath, originalName, mimeType, buffer }) {
  const detectedType = detectImageType(buffer);

  if (!detectedType) {
    return {
      valid: false,
      message: "Uploaded file content is not a valid JPG, PNG, or WEBP image.",
    };
  }

  const signature = IMAGE_SIGNATURES[detectedType];
  const originalExtension = path.extname(originalName || "").toLowerCase();
  const savedExtension = path.extname(filePath || "").toLowerCase();

  if (mimeType !== signature.mimeType) {
    return {
      valid: false,
      message:
        "Uploaded file MIME type does not match the actual image content.",
    };
  }

  if (!signature.extensions.includes(originalExtension)) {
    return {
      valid: false,
      message:
        "Uploaded file extension does not match the actual image content.",
    };
  }

  if (!signature.extensions.includes(savedExtension)) {
    return {
      valid: false,
      message: "Saved file extension does not match the actual image content.",
    };
  }

  return {
    valid: true,
    detectedType,
  };
}

module.exports = {
  detectImageType,
  validateImageSignature,
};
