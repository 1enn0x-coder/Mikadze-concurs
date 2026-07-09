const storeSettingsRepository = require("./storeSettings.repository");

function cleanOptionalString(value) {
  const cleaned = String(value || "").trim();
  return cleaned || null;
}

function normalizeStoreSettingsPayload(body) {
  return {
    store_name_en: cleanOptionalString(body.store_name_en),
    store_name_ka: cleanOptionalString(body.store_name_ka),
    phone: cleanOptionalString(body.phone),
    email: cleanOptionalString(body.email),
    address_en: cleanOptionalString(body.address_en),
    address_ka: cleanOptionalString(body.address_ka),
    instagram_url: cleanOptionalString(body.instagram_url),
    facebook_url: cleanOptionalString(body.facebook_url),
    tiktok_url: cleanOptionalString(body.tiktok_url),
    footer_text_en: cleanOptionalString(body.footer_text_en),
    footer_text_ka: cleanOptionalString(body.footer_text_ka),
  };
}

async function getPublicStoreSettings() {
  return storeSettingsRepository.findPublicStoreSettings();
}

async function getAdminStoreSettings() {
  return storeSettingsRepository.findAdminStoreSettings();
}

async function updateAdminStoreSettings(body) {
  const settings = normalizeStoreSettingsPayload(body);

  await storeSettingsRepository.upsertStoreSettings(settings);

  return storeSettingsRepository.findAdminStoreSettings();
}

module.exports = {
  getPublicStoreSettings,
  getAdminStoreSettings,
  updateAdminStoreSettings,
};
