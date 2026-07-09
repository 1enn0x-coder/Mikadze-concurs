const ApiError = require("../../shared/ApiError");
const deliveryOptionsRepository = require("./deliveryOptions.repository");

function normalizeBoolean(value, fallback = false) {
  if (value === undefined || value === null) {
    return fallback ? 1 : 0;
  }

  return value ? 1 : 0;
}

function normalizeNullableString(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = String(value).trim();

  return trimmed === "" ? null : trimmed;
}

function normalizeSortOrder(value) {
  const numberValue = Number(value);

  if (!Number.isInteger(numberValue)) {
    return 0;
  }

  return numberValue;
}

function normalizePrice(value) {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue) || numberValue < 0) {
    throw new ApiError(400, "Delivery price must be a non-negative number.");
  }

  return Number(numberValue.toFixed(2));
}

function normalizeDeliveryOptionInput(body) {
  return {
    name_en: String(body.name_en || "").trim(),
    name_ka: String(body.name_ka || "").trim(),
    description_en: normalizeNullableString(body.description_en),
    description_ka: normalizeNullableString(body.description_ka),
    price_gel: normalizePrice(body.price_gel),
    is_active: normalizeBoolean(body.is_active, true),
    sort_order: normalizeSortOrder(body.sort_order),
  };
}

function normalizeDeliveryOptionForResponse(option) {
  return {
    ...option,
    price_gel: Number(option.price_gel || 0),
    is_active: Boolean(option.is_active),
    sort_order: Number(option.sort_order || 0),
  };
}

async function getPublicDeliveryOptions() {
  const options = await deliveryOptionsRepository.findPublicDeliveryOptions();

  return options.map(normalizeDeliveryOptionForResponse);
}

async function getAdminDeliveryOptions() {
  const options = await deliveryOptionsRepository.findAdminDeliveryOptions();

  return options.map(normalizeDeliveryOptionForResponse);
}

async function getAdminDeliveryOptionById(id) {
  const option =
    await deliveryOptionsRepository.findAdminDeliveryOptionById(id);

  if (!option) {
    throw new ApiError(404, "Delivery option not found.");
  }

  return normalizeDeliveryOptionForResponse(option);
}

async function createAdminDeliveryOption(body) {
  const data = normalizeDeliveryOptionInput(body);

  const option = await deliveryOptionsRepository.createDeliveryOption(data);

  return normalizeDeliveryOptionForResponse(option);
}

async function updateAdminDeliveryOption(id, body) {
  await getAdminDeliveryOptionById(id);

  const data = normalizeDeliveryOptionInput(body);

  await deliveryOptionsRepository.updateDeliveryOption(id, data);

  return getAdminDeliveryOptionById(id);
}

async function deleteAdminDeliveryOption(id) {
  await getAdminDeliveryOptionById(id);

  await deliveryOptionsRepository.softDeleteDeliveryOption(id);

  return {
    id: Number(id),
    is_active: false,
  };
}

module.exports = {
  getPublicDeliveryOptions,
  getAdminDeliveryOptions,
  getAdminDeliveryOptionById,
  createAdminDeliveryOption,
  updateAdminDeliveryOption,
  deleteAdminDeliveryOption,
};
