const rawAssetBaseUrl =
  import.meta.env.VITE_ASSET_BASE_URL || "http://localhost:5000";

export const ASSET_BASE_URL = rawAssetBaseUrl.replace(/\/$/, "");

export function assetUrl(path = "") {
  if (!path) {
    return "";
  }

  if (/^(?:https?:)?\/\//i.test(path) || path.startsWith("data:")) {
    return path;
  }

  return `${ASSET_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
