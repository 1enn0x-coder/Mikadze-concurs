const asyncHandler = require("../../shared/asyncHandler");
const orderRequestsService = require("./orderRequests.service");

function getAdminId(req) {
  return req.admin?.id || req.adminId || req.user?.id || null;
}

const getPublicStatus = asyncHandler(async (req, res) => {
  const status = orderRequestsService.getPublicModuleStatus();

  return res.status(200).json({
    success: true,
    status,
  });
});

const getAdminStatus = asyncHandler(async (req, res) => {
  const status = orderRequestsService.getAdminModuleStatus();

  return res.status(200).json({
    success: true,
    status,
  });
});

const createPublicOrderRequest = asyncHandler(async (req, res) => {
  const result = await orderRequestsService.createPublicOrderRequest(req.body);

  return res.status(201).json({
    success: true,
    message: result.message,
    order: result.order,
    request: result.request,
    request_availability: result.request_availability,
  });
});

const reviewAdminOrderRequest = asyncHandler(async (req, res) => {
  const result = await orderRequestsService.reviewAdminOrderRequest(
    req.params.id,
    req.body,
    getAdminId(req),
  );

  return res.status(200).json({
    success: true,
    message: result.message,
    order: result.order,
    request: result.request,
    stock_restored: result.stock_restored,
  });
});

module.exports = {
  getPublicStatus,
  getAdminStatus,
  createPublicOrderRequest,
  reviewAdminOrderRequest,
};
