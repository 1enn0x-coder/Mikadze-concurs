const asyncHandler = require("../../shared/asyncHandler");
const storeSettingsService = require("./storeSettings.service");

const getPublicStoreSettings = asyncHandler(async (req, res) => {
  const settings = await storeSettingsService.getPublicStoreSettings();

  return res.status(200).json({
    success: true,
    settings,
  });
});

const getAdminStoreSettings = asyncHandler(async (req, res) => {
  const settings = await storeSettingsService.getAdminStoreSettings();

  return res.status(200).json({
    success: true,
    settings,
  });
});

const updateAdminStoreSettings = asyncHandler(async (req, res) => {
  const settings = await storeSettingsService.updateAdminStoreSettings(req.body);

  return res.status(200).json({
    success: true,
    message: "Store settings updated successfully.",
    settings,
  });
});

module.exports = {
  getPublicStoreSettings,
  getAdminStoreSettings,
  updateAdminStoreSettings,
};
