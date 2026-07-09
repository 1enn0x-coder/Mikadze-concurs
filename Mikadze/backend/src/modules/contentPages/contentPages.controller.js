const asyncHandler = require("../../shared/asyncHandler");
const contentPagesService = require("./contentPages.service");

const getPublicContentPages = asyncHandler(async (req, res) => {
  const pages = await contentPagesService.getPublicContentPages(
    req.contentPagePlacement || req.query.placement,
  );

  return res.status(200).json({
    success: true,
    pages,
  });
});

const getPublicContentPageBySlug = asyncHandler(async (req, res) => {
  const page = await contentPagesService.getPublicContentPageBySlug(
    req.params.slug,
  );

  return res.status(200).json({
    success: true,
    page,
  });
});

const getAdminContentPages = asyncHandler(async (req, res) => {
  const pages = await contentPagesService.getAdminContentPages();

  return res.status(200).json({
    success: true,
    pages,
  });
});

const getAdminContentPageById = asyncHandler(async (req, res) => {
  const page = await contentPagesService.getAdminContentPageById(req.params.id);

  return res.status(200).json({
    success: true,
    page,
  });
});

const updateAdminContentPage = asyncHandler(async (req, res) => {
  const page = await contentPagesService.updateAdminContentPage(
    req.params.id,
    req.body,
  );

  return res.status(200).json({
    success: true,
    message: "Content page updated successfully.",
    page,
  });
});

module.exports = {
  getPublicContentPages,
  getPublicContentPageBySlug,
  getAdminContentPages,
  getAdminContentPageById,
  updateAdminContentPage,
};
