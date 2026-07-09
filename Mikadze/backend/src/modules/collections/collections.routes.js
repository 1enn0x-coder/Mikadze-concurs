const express = require("express");

const { protectAdmin } = require("../../shared/adminAuthMiddleware");
const validateRequest = require("../../shared/validationMiddleware");
const collectionsController = require("./collections.controller");
const {
  validateCollectionSlug,
  validateCollectionId,
  validateCreateCollection,
  validateUpdateCollection,
} = require("./collections.validation");

const publicRouter = express.Router();
const adminRouter = express.Router();

publicRouter.get("/", collectionsController.getPublicCollections);

publicRouter.get(
  "/featured-nav",
  collectionsController.getFeaturedNavCollections,
);

publicRouter.get(
  "/:slug",
  validateCollectionSlug,
  validateRequest,
  collectionsController.getPublicCollectionBySlug,
);

adminRouter.use(protectAdmin);

adminRouter.get("/", collectionsController.getAdminCollections);

adminRouter.post(
  "/",
  validateCreateCollection,
  validateRequest,
  collectionsController.createAdminCollection,
);

adminRouter.get(
  "/:id",
  validateCollectionId,
  validateRequest,
  collectionsController.getAdminCollectionById,
);

adminRouter.patch(
  "/:id",
  validateUpdateCollection,
  validateRequest,
  collectionsController.updateAdminCollection,
);

adminRouter.delete(
  "/:id",
  validateCollectionId,
  validateRequest,
  collectionsController.deleteAdminCollection,
);

module.exports = {
  publicRouter,
  adminRouter,
};
