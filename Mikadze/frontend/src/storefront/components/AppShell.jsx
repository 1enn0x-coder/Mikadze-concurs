import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import Footer from "./Footer.jsx";
import Navbar from "./Navbar.jsx";
import "../storefront.css";

const CART_STORAGE_KEY = "mikadze-cart";

function readCartQuantity() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");

    if (!Array.isArray(parsed)) {
      return 0;
    }

    return parsed.reduce(
      (sum, item) => sum + Math.max(0, Number(item?.quantity || 0)),
      0,
    );
  } catch {
    return 0;
  }
}

export default function AppShell() {
  const [cartCount, setCartCount] = useState(readCartQuantity);

  useEffect(() => {
    const updateCartCount = () => setCartCount(readCartQuantity());

    window.addEventListener("mikadze:cart-updated", updateCartCount);
    window.addEventListener("storage", updateCartCount);

    return () => {
      window.removeEventListener("mikadze:cart-updated", updateCartCount);
      window.removeEventListener("storage", updateCartCount);
    };
  }, []);

  return (
    <div className="storefront-app">
      <a className="sf-skip-link" href="#main-content">
        Skip to main content
      </a>
      <Navbar cartCount={cartCount} />
      <div id="main-content">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}
