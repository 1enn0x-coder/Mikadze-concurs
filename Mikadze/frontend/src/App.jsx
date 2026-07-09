import { Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import CartDrawer from "./pages/CartDrawer";
import { useI18n } from "./i18n/I18nProvider";

export default function App() {
  const { t } = useI18n();
  const [showCart, setShowCart] = useState(false);
  const [cartStatus, setCartStatus] = useState({
    type: "",
    text: "",
  });

  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem("cart");
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (error) {
      console.error("Failed to parse cart from localStorage:", error);
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!cartStatus?.text) return;

    const timer = window.setTimeout(() => {
      setCartStatus({
        type: "",
        text: "",
      });
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [cartStatus]);

  useEffect(() => {
    const enableKeyboardMode = (event) => {
      if (event.key === "Tab") {
        document.body.classList.add("using-keyboard");
      }
    };

    const disableKeyboardMode = () => {
      document.body.classList.remove("using-keyboard");
    };

    window.addEventListener("keydown", enableKeyboardMode);
    window.addEventListener("mousedown", disableKeyboardMode);
    window.addEventListener("pointerdown", disableKeyboardMode);
    window.addEventListener("touchstart", disableKeyboardMode);

    return () => {
      window.removeEventListener("keydown", enableKeyboardMode);
      window.removeEventListener("mousedown", disableKeyboardMode);
      window.removeEventListener("pointerdown", disableKeyboardMode);
      window.removeEventListener("touchstart", disableKeyboardMode);
    };
  }, []);

  const addToCart = (newItem) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find(
        (item) => item.variantId === newItem.variantId,
      );

      const safeStock = Number(newItem.stock ?? 0);
      const incomingQty = Number(newItem.quantity ?? 1);

      if (safeStock <= 0) {
        setCartStatus({
          type: "error",
          text: t("cart.itemUnavailable"),
        });
        return prevCart;
      }

      if (existingItem) {
        const nextQty = Math.min(
          existingItem.quantity + incomingQty,
          safeStock,
        );

        if (nextQty === existingItem.quantity) {
          setCartStatus({
            type: "error",
            text: t("cart.maxQuantityReached"),
          });
          return prevCart;
        }

        setCartStatus({
          type: "success",
          text: t("cart.quantityUpdated"),
        });

        return prevCart.map((item) =>
          item.variantId === newItem.variantId
            ? {
                ...item,
                stock: safeStock,
                price: Number(newItem.price ?? item.price),
                image: newItem.image || item.image,
                slug: newItem.slug || item.slug,
                quantity: nextQty,
              }
            : item,
        );
      }

      setCartStatus({
        type: "success",
        text: t("cart.addedToBag"),
      });

      return [
        ...prevCart,
        {
          ...newItem,
          stock: safeStock,
          price: Number(newItem.price ?? 0),
          quantity: Math.min(incomingQty, safeStock),
        },
      ];
    });
  };

  const removeFromCart = (variantId) => {
    setCart((prevCart) =>
      prevCart.filter((item) => item.variantId !== variantId),
    );

    setCartStatus({
      type: "success",
      text: t("cart.removedFromBag"),
    });
  };

  const increaseQuantity = (variantId) => {
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.variantId !== variantId) return item;

        const stock = Number(item.stock ?? 0);

        if (stock <= 0 || item.quantity >= stock) {
          setCartStatus({
            type: "error",
            text: t("cart.maxQuantityReached"),
          });
          return item;
        }

        setCartStatus({
          type: "success",
          text: t("cart.quantityUpdated"),
        });

        return {
          ...item,
          quantity: item.quantity + 1,
        };
      }),
    );
  };

  const decreaseQuantity = (variantId) => {
    const currentItem = cart.find((item) => item.variantId === variantId);

    if (!currentItem) return;

    if (currentItem.quantity <= 1) {
      removeFromCart(variantId);
      return;
    }

    setCart((prevCart) =>
      prevCart.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: item.quantity - 1 }
          : item,
      ),
    );

    setCartStatus({
      type: "success",
      text: t("cart.quantityUpdated"),
    });
  };

  const openCart = () => setShowCart(true);
  const closeCart = () => setShowCart(false);

  const clearCartStatus = () =>
    setCartStatus({
      type: "",
      text: "",
    });

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="storefront-shell">
      <a href="#main-content" className="skip-link">
        {t("common.skipToMainContent")}
      </a>

      <ScrollToTop focusTargetId="main-content" />

      <Navbar openCart={openCart} cartCount={cartCount} />

      <hr className="storefront-divider" />

      <main id="main-content" tabIndex={-1} className="storefront-main">
        <Outlet
          context={{
            cart,
            setCart,
            addToCart,
            removeFromCart,
            increaseQuantity,
            decreaseQuantity,
            openCart,
            closeCart,
            cartStatus,
            clearCartStatus,
          }}
        />
      </main>

      <CartDrawer
        showCart={showCart}
        closeCart={closeCart}
        cart={cart}
        removeFromCart={removeFromCart}
        increaseQuantity={increaseQuantity}
        decreaseQuantity={decreaseQuantity}
        cartStatus={cartStatus}
        clearCartStatus={clearCartStatus}
      />

      <hr className="storefront-divider" />

      <Footer />
    </div>
  );
}
