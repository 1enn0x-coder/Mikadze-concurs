const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const validateRequest = require("../../shared/validationMiddleware");

const {
  validateContentPageId,
  validateContentPageSlug,
  validateContentPagePayload,
} = require("./contentPages.validation");

const contentPagesController = require("./contentPages.controller");

const router = express.Router();

router.get("/content-pages/footer", (req, res, next) => {
  req.contentPagePlacement = "footer";
  return contentPagesController.getPublicContentPages(req, res, next);
});

router.get("/content-pages/checkout", (req, res, next) => {
  req.contentPagePlacement = "checkout";
  return contentPagesController.getPublicContentPages(req, res, next);
});

router.get("/content-pages", contentPagesController.getPublicContentPages);

router.get(
  "/content-pages/:slug",
  validateContentPageSlug,
  validateRequest,
  contentPagesController.getPublicContentPageBySlug,
);

router.get(
  "/admin/content-pages",
  protectAdmin,
  contentPagesController.getAdminContentPages,
);

router.get(
  "/admin/content-pages/:id",
  protectAdmin,
  validateContentPageId,
  validateRequest,
  contentPagesController.getAdminContentPageById,
);

router.put(
  "/admin/content-pages/:id",
  protectAdmin,
  validateContentPageId,
  validateContentPagePayload,
  validateRequest,
  contentPagesController.updateAdminContentPage,
);

module.exports = router;
