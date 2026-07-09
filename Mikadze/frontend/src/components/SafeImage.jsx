import { useMemo, useState } from "react";
import { assetUrl } from "../storefront/lib/assets.js";

function isUsableSource(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export default function SafeImage({
  src = "",
  alt = "",
  className = "",
  fallbackClassName = "",
  fallbackText = "Image unavailable",
  draggable = false,
  loading = "lazy",
  ...props
}) {
  const [hasError, setHasError] = useState(false);

  const resolvedSrc = useMemo(() => {
    if (!isUsableSource(src)) return "";
    return assetUrl(src);
  }, [src]);

  const shouldShowFallback = hasError || !isUsableSource(resolvedSrc);

  if (shouldShowFallback) {
    return (
      <div
        className={fallbackClassName || className}
        role="img"
        aria-label={alt || fallbackText}
        {...props}
      >
        <span>{fallbackText}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      draggable={draggable}
      loading={loading}
      onError={() => setHasError(true)}
      {...props}
    />
  );
}
