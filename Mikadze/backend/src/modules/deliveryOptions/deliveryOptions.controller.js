const asyncHandler = require("../../shared/asyncHandler");
const deliveryOptionsService = require("./deliveryOptions.service");

const getPublicDeliveryOptions = asyncHandler(async (req, res) => {
  const deliveryOptions =
    await deliveryOptionsService.getPublicDeliveryOptions();

  return res.status(200).json({
    success: true,
    count: deliveryOptions.length,
    delivery_options: deliveryOptions,
  });
});

const getAdminDeliveryOptions = asyncHandler(async (req, res) => {
  const deliveryOptions =
    await deliveryOptionsService.getAdminDeliveryOptions();

  return res.status(200).json({
    success: true,
    count: deliveryOptions.length,
    delivery_options: deliveryOptions,
  });
});

const getAdminDeliveryOptionById = asyncHandler(async (req, res) => {
  const deliveryOption =
    await deliveryOptionsService.getAdminDeliveryOptionById(req.params.id);

  return res.status(200).json({
    success: true,
    delivery_option: deliveryOption,
  });
});

const createAdminDeliveryOption = asyncHandler(async (req, res) => {
  const deliveryOption = await deliveryOptionsService.createAdminDeliveryOption(
    req.body,
  );

  return res.status(201).json({
    success: true,
    message: "Delivery option created successfully.",
    delivery_option: deliveryOption,
  });
});

const updateAdminDeliveryOption = asyncHandler(async (req, res) => {
  const deliveryOption = await deliveryOptionsService.updateAdminDeliveryOption(
    req.params.id,
    req.body,
  );

  return res.status(200).json({
    success: true,
    message: "Delivery option updated successfully.",
    delivery_option: deliveryOption,
  });
});

const deleteAdminDeliveryOption = asyncHandler(async (req, res) => {
  const result = await deliveryOptionsService.deleteAdminDeliveryOption(
    req.params.id,
  );

  return res.status(200).json({
    success: true,
    message: "Delivery option deactivated successfully.",
    delivery_option: result,
  });
});

module.exports = {
  getPublicDeliveryOptions,
  getAdminDeliveryOptions,
  getAdminDeliveryOptionById,
  createAdminDeliveryOption,
  updateAdminDeliveryOption,
  deleteAdminDeliveryOption,
};
