import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import "bootstrap/dist/css/bootstrap.min.css";

import { I18nProvider } from "./i18n/I18nProvider.jsx";

import "./index.css";
import AppShell from "./storefront/components/AppShell.jsx";
import Home from "./storefront/pages/Home.jsx";
import Products from "./storefront/pages/Products.jsx";
import Collections from "./storefront/pages/Collections.jsx";
import ProductDetails from "./storefront/pages/ProductDetails.jsx";
import Cart from "./storefront/pages/Cart.jsx";
import Checkout from "./storefront/pages/Checkout.jsx";
import DemoPayment from "./storefront/pages/DemoPayment.jsx";
import OrderConfirmation from "./storefront/pages/OrderConfirmation.jsx";
import TrackOrder from "./storefront/pages/TrackOrder.jsx";
import ContentPage from "./storefront/pages/ContentPage.jsx";
import StorefrontNotFound from "./storefront/pages/NotFound.jsx";

import AdminLogin from "./admin/pages/AdminLogin.jsx";
import AdminDashboard from "./admin/pages/AdminDashboard.jsx";
import AdminLayout from "./admin/components/AdminLayout.jsx";
import AdminProducts from "./admin/pages/AdminProducts.jsx";
import AdminProductForm from "./admin/pages/AdminProductForm.jsx";
import AdminCategories from "./admin/pages/AdminCategories.jsx";
import AdminCollections from "./admin/pages/AdminCollections.jsx";
import AdminDeliveryOptions from "./admin/pages/AdminDeliveryOptions.jsx";
import AdminStoreSettings from "./admin/pages/AdminStoreSettings.jsx";
import AdminOrders from "./admin/pages/AdminOrders.jsx";
import AdminOrderDetails from "./admin/pages/AdminOrderDetails.jsx";
import AdminContentPages from "./admin/pages/AdminContentPages.jsx";
import AdminContentPageEdit from "./admin/pages/AdminContentPageEdit.jsx";
import ProtectedAdminRoute from "./admin/components/ProtectedAdminRoute.jsx";

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Home /> },
      { path: "products", element: <Products /> },
      { path: "products/:slug", element: <ProductDetails /> },
      { path: "collections", element: <Collections /> },
      { path: "cart", element: <Cart /> },
      { path: "checkout", element: <Checkout /> },
      { path: "demo-payment", element: <DemoPayment /> },
      {
        path: "order-confirmation/:publicToken",
        element: <OrderConfirmation />,
      },
      { path: "track-order", element: <TrackOrder /> },
      { path: "pages/:slug", element: <ContentPage /> },
      { path: "*", element: <StorefrontNotFound /> },
    ],
  },
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    element: <ProtectedAdminRoute />,
    children: [
      {
        path: "/admin",
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminDashboard /> },
          { path: "products", element: <AdminProducts /> },
          { path: "products/new", element: <AdminProductForm /> },
          { path: "products/:id/edit", element: <AdminProductForm /> },
          { path: "categories", element: <AdminCategories /> },
          { path: "collections", element: <AdminCollections /> },
          { path: "delivery-options", element: <AdminDeliveryOptions /> },
          { path: "store-settings", element: <AdminStoreSettings /> },
          { path: "orders", element: <AdminOrders /> },
          { path: "orders/:id", element: <AdminOrderDetails /> },
          { path: "content-pages", element: <AdminContentPages /> },
          {
            path: "content-pages/:id/edit",
            element: <AdminContentPageEdit />,
          },
        ],
      },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  </StrictMode>,
);
