const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

const ASSET_BASE =
  import.meta.env.VITE_ASSET_BASE_URL || "http://localhost:5000";

export async function fetchProducts(filters = {}) {
  const params = new URLSearchParams();

  if (filters.search) params.append("search", filters.search);
  if (filters.category) params.append("category", filters.category);
  if (filters.color) params.append("color", filters.color);
  if (filters.sort) params.append("sort", filters.sort);

  const url = `${API_BASE}/products${
    params.toString() ? `?${params.toString()}` : ""
  }`;

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch products");
  }

  return data.products;
}

export async function fetchCategories() {
  const response = await fetch(`${API_BASE}/categories`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch categories");
  }

  return data.categories;
}

export async function fetchProductColors() {
  const response = await fetch(`${API_BASE}/products/colors`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch product colors");
  }

  return data.colors;
}

export async function fetchProductBySlug(slug) {
  const response = await fetch(`${API_BASE}/products/${slug}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch product");
  }

  return data.product;
}

export function getImageUrl(imagePath) {
  if (!imagePath) return "";
  if (imagePath.startsWith("http")) return imagePath;
  return `${ASSET_BASE}${imagePath}`;
}

export async function initiatePayment(payload) {
  const response = await fetch(`${API_BASE}/payments/initiate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to initiate payment");
    error.fieldErrors = data.fieldErrors || null;
    error.statusCode = response.status;
    throw error;
  }

  return data;
}

export async function completeMockPayment(payload) {
  const response = await fetch(`${API_BASE}/payments/mock/complete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to complete payment");
  }

  return data;
}

export async function getPaymentStatus(paymentId) {
  const response = await fetch(`${API_BASE}/payments/status/${paymentId}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch payment status");
  }

  return data;
}

export async function fetchOrderSummary(orderId, paymentId) {
  const params = new URLSearchParams();

  if (paymentId) {
    params.set("paymentId", paymentId);
  }

  const queryString = params.toString();

  const response = await fetch(
    `${API_BASE}/orders/${orderId}/summary${
      queryString ? `?${queryString}` : ""
    }`,
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch order summary");
  }

  return data.order;
}

export async function fetchContentPageBySlug(slug) {
  const response = await fetch(`${API_BASE}/content-pages/${slug}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch content page");
  }

  return data.page;
}

export async function fetchContentPages(placement = "") {
  const params = new URLSearchParams();

  if (placement) {
    params.set("placement", placement);
  }

  const queryString = params.toString();

  const response = await fetch(
    `${API_BASE}/content-pages${queryString ? `?${queryString}` : ""}`,
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch content pages");
  }

  return data.pages;
}
