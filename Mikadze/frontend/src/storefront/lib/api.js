const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const API_BASE_URL = rawBaseUrl.replace(/\/$/, "");

export function apiUrl(path = "") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export async function apiRequest(path, options = {}) {
  const response = await fetch(apiUrl(path), options);
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "object" && data !== null
        ? data.message || data.error
        : data;

    throw new Error(message || `Request failed with status ${response.status}`);
  }

  return data;
}

export function fetchFooterPages(options = {}) {
  return apiRequest("/content-pages/footer", options);
}

export function fetchStoreSettings(options = {}) {
  return apiRequest("/store-settings", options);
}

export function fetchProducts(options = {}) {
  return apiRequest("/products?sort=newest", options);
}
