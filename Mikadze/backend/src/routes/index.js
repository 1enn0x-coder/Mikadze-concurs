const express = require("express");

const pool = require("../config/db");
const asyncHandler = require("../shared/asyncHandler");

const authRoutes = require("../modules/auth/auth.routes");
const categoryRoutes = require("../modules/categories/categories.routes");
const uploadRoutes = require("../modules/uploads/uploads.routes");
const storeSettingsRoutes = require("../modules/storeSettings/storeSettings.routes");
const contentPagesRoutes = require("../modules/contentPages/contentPages.routes");
const catalogRoutes = require("../modules/catalog/catalog.routes");
const adminProductsRoutes = require("../modules/adminProducts/adminProducts.routes");
const adminOrdersRoutes = require("../modules/adminOrders/adminOrders.routes");
const ordersRoutes = require("../modules/orders/orders.routes");
const {
  publicRouter: collectionsPublicRoutes,
  adminRouter: collectionsAdminRoutes,
} = require("../modules/collections/collections.routes");
const {
  publicRouter: deliveryOptionsPublicRoutes,
  adminRouter: deliveryOptionsAdminRoutes,
} = require("../modules/deliveryOptions/deliveryOptions.routes");
const checkoutRoutes = require("../modules/checkout/checkout.routes");
const paymentsRoutes = require("../modules/payments/payments.routes");

const {
  publicRouter: orderRequestsPublicRoutes,
  adminRouter: orderRequestsAdminRoutes,
} = require("../modules/orderRequests/orderRequests.routes");

const router = express.Router();

router.get(
  "/health",
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query("SELECT 1 AS db_ok");

    return res.status(200).json({
      success: true,
      message: "API is healthy",
      database: rows[0]?.db_ok === 1 ? "connected" : "not connected",
    });
  }),
);

router.use("/admin", authRoutes);
router.use("/admin/categories", categoryRoutes);
router.use("/admin/uploads", uploadRoutes);
router.use("/admin/products", adminProductsRoutes);
router.use("/admin/orders", adminOrdersRoutes);
router.use("/admin/collections", collectionsAdminRoutes);
router.use("/admin/delivery-options", deliveryOptionsAdminRoutes);

router.use("/orders", ordersRoutes);

router.use("/collections", collectionsPublicRoutes);

router.use("/delivery-options", deliveryOptionsPublicRoutes);

router.use("/checkouts", checkoutRoutes);

router.use("/payments", paymentsRoutes);

router.use("/admin/order-requests", orderRequestsAdminRoutes);
router.use("/order-requests", orderRequestsPublicRoutes);

router.use("/", storeSettingsRoutes);
router.use("/", contentPagesRoutes);
router.use("/", catalogRoutes);

module.exports = router;
