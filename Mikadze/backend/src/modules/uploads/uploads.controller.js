const fs = require("fs");
const path = require("path");

const asyncHandler = require("../../shared/asyncHandler");
const { validateImageSignature } = require("./imageSignature");

function deleteFileQuietly(filePath) {
  if (!filePath) {
    return;
  }

  fs.unlink(filePath, () => {});
}

async function readFileHeader(filePath, bytesToRead = 16) {
  const fileHandle = await fs.promises.open(filePath, "r");

  try {
    const buffer = Buffer.alloc(bytesToRead);
    const { bytesRead } = await fileHandle.read(buffer, 0, bytesToRead, 0);

    return buffer.subarray(0, bytesRead);
  } finally {
    await fileHandle.close();
  }
}

const uploadAdminProductImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Image file is required.",
    });
  }

  const headerBuffer = await readFileHeader(req.file.path);

  const validation = validateImageSignature({
    filePath: req.file.path,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    buffer: headerBuffer,
  });

  if (!validation.valid) {
    deleteFileQuietly(req.file.path);

    return res.status(400).json({
      success: false,
      message: validation.message,
    });
  }

  const imageUrl = `/uploads/products/${req.file.filename}`;

  return res.status(201).json({
    success: true,
    message: "Image uploaded successfully.",
    imageUrl,
    file: {
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      detectedType: validation.detectedType,
      size: req.file.size,
    },
  });
});

function deleteUploadedFileIfRequestFailed(error, req, res, next) {
  if (req.file?.path) {
    const resolvedFilePath = path.resolve(req.file.path);
    deleteFileQuietly(resolvedFilePath);
  }

  return next(error);
}

module.exports = {
  uploadAdminProductImage,
  deleteUploadedFileIfRequestFailed,
};
