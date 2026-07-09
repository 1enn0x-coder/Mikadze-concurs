const asyncHandler = require("../../shared/asyncHandler");
const ordersService = require("./orders.service");

const trackOrder = asyncHandler(async (req, res) => {
  const order = await ordersService.getPublicOrderForTracking(
    req.body.order_number,
    req.body.customer_phone,
  );

  return res.status(200).json({
    success: true,
    order,
  });
});

const getOrderConfirmation = asyncHandler(async (req, res) => {
  const order = await ordersService.getPublicOrderConfirmation(
    req.params.publicToken,
  );

  return res.status(200).json({
    success: true,
    order,
  });
});

module.exports = {
  trackOrder,
  getOrderConfirmation,
};
