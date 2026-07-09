const asyncHandler = require("../../shared/asyncHandler");
const checkoutService = require("./checkout.service");

const createCheckoutSession = asyncHandler(async (req, res) => {
  const checkout = await checkoutService.createCheckoutSession(req.body);

  return res.status(201).json({
    success: true,
    message: "Checkout session created successfully.",
    checkout,
  });
});

const getCheckoutSessionByToken = asyncHandler(async (req, res) => {
  const checkout = await checkoutService.getCheckoutSessionByToken(
    req.params.token,
  );

  return res.status(200).json({
    success: true,
    checkout,
  });
});

module.exports = {
  createCheckoutSession,
  getCheckoutSessionByToken,
};
