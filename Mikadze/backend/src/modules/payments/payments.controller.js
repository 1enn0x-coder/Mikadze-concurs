const asyncHandler = require("../../shared/asyncHandler");
const paymentsService = require("./payments.service");

const startDemoPayment = asyncHandler(async (req, res) => {
  const result = await paymentsService.startDemoPayment(req.body);

  return res.status(201).json({
    success: true,
    message: result.reused
      ? "Existing pending demo payment returned."
      : "Demo payment started successfully.",
    reused: result.reused,
    payment_attempt: result.payment_attempt,
    checkout: result.checkout,
  });
});

const declineDemoPayment = asyncHandler(async (req, res) => {
  const result = await paymentsService.declineDemoPayment(req.body);

  return res.status(200).json({
    success: true,
    message: result.already_declined
      ? "Demo payment was already declined."
      : "Demo payment declined successfully.",
    already_declined: result.already_declined,
    payment_attempt: result.payment_attempt,
    checkout: result.checkout,
  });
});

const succeedDemoPayment = asyncHandler(async (req, res) => {
  const result = await paymentsService.succeedDemoPayment(req.body);

  return res.status(200).json({
    success: true,
    message: result.already_succeeded
      ? "Demo payment was already successful. Existing order returned."
      : "Demo payment succeeded and order created successfully.",
    already_succeeded: result.already_succeeded,
    payment_attempt: result.payment_attempt,
    checkout: result.checkout,
    order: result.order,
  });
});

const getPaymentAttemptByProviderPaymentId = asyncHandler(async (req, res) => {
  const paymentAttempt =
    await paymentsService.getPaymentAttemptByProviderPaymentId(
      req.params.providerPaymentId,
    );

  return res.status(200).json({
    success: true,
    payment_attempt: paymentAttempt,
  });
});

module.exports = {
  startDemoPayment,
  declineDemoPayment,
  succeedDemoPayment,
  getPaymentAttemptByProviderPaymentId,
};
