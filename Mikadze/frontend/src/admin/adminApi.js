import { getAdminToken, clearAdminSession } from "./adminAuth";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

async function parseResponse(response) {
  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearAdminSession();
    }

    throw new Error(data?.message || "Request failed");
  }

  return data;
}

export async function loginAdmin(payload) {
  const response = await fetch(`${API_BASE}/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  return parseResponse(response);
}

export async function adminFetch(endpoint, options = {}) {
  const token = getAdminToken();

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: token ? `Bearer ${token}` : "",
      ...(options.headers || {}),
    },
  });

  return parseResponse(response);
}

export async function adminUploadFetch(endpoint, formData) {
  const token = getAdminToken();

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
    },
    body: formData,
  });

  return parseResponse(response);
}

export function uploadAdminProductImage(file) {
  const formData = new FormData();
  formData.append("image", file);

  return adminUploadFetch("/admin/uploads/product-image", formData);
}

export function getAdminProducts() {
  return adminFetch("/admin/products");
}

export function getAdminProductById(id) {
  return adminFetch(`/admin/products/${id}`);
}

export function createAdminProduct(payload) {
  return adminFetch("/admin/products", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminProduct(id, payload) {
  return adminFetch(`/admin/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminProduct(id) {
  return adminFetch(`/admin/products/${id}`, {
    method: "DELETE",
  });
}

export function updateAdminProductStatus(id, isActive) {
  return adminFetch(`/admin/products/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });
}

export function createAdminCategory(payload) {
  return adminFetch("/admin/categories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getAdminCategories() {
  return adminFetch("/admin/categories");
}

export function updateAdminCategory(id, payload) {
  return adminFetch(`/admin/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminCategory(id) {
  return adminFetch(`/admin/categories/${id}`, {
    method: "DELETE",
  });
}

export function updateAdminCategoryStatus(id, isActive) {
  return adminFetch(`/admin/categories/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ is_active: isActive }),
  });
}

export function getAdminCollections() {
  return adminFetch("/admin/collections");
}

export function getAdminCollectionById(id) {
  return adminFetch(`/admin/collections/${id}`);
}

export function createAdminCollection(payload) {
  return adminFetch("/admin/collections", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminCollection(id, payload) {
  return adminFetch(`/admin/collections/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminCollection(id) {
  return adminFetch(`/admin/collections/${id}`, {
    method: "DELETE",
  });
}

export function getAdminDeliveryOptions() {
  return adminFetch("/admin/delivery-options");
}

export function getAdminDeliveryOptionById(id) {
  return adminFetch(`/admin/delivery-options/${id}`);
}

export function createAdminDeliveryOption(payload) {
  return adminFetch("/admin/delivery-options", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAdminDeliveryOption(id, payload) {
  return adminFetch(`/admin/delivery-options/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminDeliveryOption(id) {
  return adminFetch(`/admin/delivery-options/${id}`, {
    method: "DELETE",
  });
}

export function getAdminStoreSettings() {
  return adminFetch("/admin/store-settings");
}

export function updateAdminStoreSettings(payload) {
  return adminFetch("/admin/store-settings", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function getCategories() {
  const response = await fetch(`${API_BASE}/categories`);
  return parseResponse(response);
}

export function getAdminOrders(filters = {}) {
  const params = new URLSearchParams();

  if (filters.search?.trim()) {
    params.set("search", filters.search.trim());
  }

  if (filters.orderStatus) {
    params.set("orderStatus", filters.orderStatus);
  }

  if (filters.paymentStatus) {
    params.set("paymentStatus", filters.paymentStatus);
  }

  if (filters.provider) {
    params.set("provider", filters.provider);
  }

  if (filters.page) {
    params.set("page", String(filters.page));
  }

  if (filters.limit) {
    params.set("limit", String(filters.limit));
  }

  const queryString = params.toString();
  const endpoint = queryString
    ? `/admin/orders?${queryString}`
    : "/admin/orders";

  return adminFetch(endpoint);
}

export function getAdminOrderById(id) {
  return adminFetch(`/admin/orders/${id}`);
}

export function updateAdminOrderStatus(id, payload) {
  return adminFetch(`/admin/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getAdminOrderRequestsStatus() {
  return adminFetch("/admin/order-requests/status");
}

export function reviewAdminOrderRequest(id, payload) {
  return adminFetch(`/admin/order-requests/${id}/review`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function getAdminContentPages() {
  return adminFetch("/admin/content-pages");
}

export function getAdminContentPageById(id) {
  return adminFetch(`/admin/content-pages/${id}`);
}

export function updateAdminContentPage(id, payload) {
  return adminFetch(`/admin/content-pages/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}
