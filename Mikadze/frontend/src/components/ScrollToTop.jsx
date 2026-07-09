import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop({ focusTargetId = "main-content" }) {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });

    const animationFrameId = window.requestAnimationFrame(() => {
      const focusTarget = document.getElementById(focusTargetId);

      if (!focusTarget) return;

      focusTarget.focus({
        preventScroll: true,
      });
    });

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [pathname, search, focusTargetId]);

  return null;
}
