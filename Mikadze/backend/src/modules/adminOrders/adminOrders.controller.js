const asyncHandler = require("../../shared/asyncHandler");
const adminOrdersService = require("./adminOrders.service");

const getAdminOrders = asyncHandler(async (req, res) => {
  const result = await adminOrdersService.getAdminOrders(req.query);

  return res.status(200).json({
    success: true,
    orders: result.orders,
    pagination: result.pagination,
    filters: result.filters,
  });
});

const getAdminOrderById = asyncHandler(async (req, res) => {
  const result = await adminOrdersService.getAdminOrderById(req.params.id);

  return res.status(200).json({
    success: true,
    order: result.order,
    payment: result.payment,
    latest_payment: result.latest_payment,
    payments: result.payments,
    payment_attempts: result.payment_attempts,
    items: result.items,
    requests: result.requests,
  });
});

const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  const requestedStatus = req.body.order_status || req.body.status;

  const result = await adminOrdersService.updateAdminOrderStatus(
    req.params.id,
    requestedStatus,
  );

  return res.status(200).json({
    success: true,
    message: result.message,
    order_status: result.order_status,
    stock_restored: result.stock_restored,
  });
});

module.exports = {
  getAdminOrders,
  getAdminOrderById,
  updateAdminOrderStatus,
};
