const pool = require("../../config/db");

async function findPublicStoreSettings() {
  const [rows] = await pool.query(`
    SELECT
      store_name_en,
      store_name_ka,
      phone,
      email,
      address_en,
      address_ka,
      instagram_url,
      facebook_url,
      tiktok_url,
      footer_text_en,
      footer_text_ka
    FROM store_settings
    WHERE id = 1
    LIMIT 1
  `);

  return rows[0] || null;
}

async function findAdminStoreSettings() {
  const [rows] = await pool.query(`
    SELECT
      id,
      store_name_en,
      store_name_ka,
      phone,
      email,
      address_en,
      address_ka,
      instagram_url,
      facebook_url,
      tiktok_url,
      footer_text_en,
      footer_text_ka,
      created_at,
      updated_at
    FROM store_settings
    WHERE id = 1
    LIMIT 1
  `);

  return rows[0] || null;
}

async function upsertStoreSettings(settings) {
  await pool.query(
    `
    INSERT INTO store_settings (
      id,
      store_name_en,
      store_name_ka,
      phone,
      email,
      address_en,
      address_ka,
      instagram_url,
      facebook_url,
      tiktok_url,
      footer_text_en,
      footer_text_ka
    )
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      store_name_en = VALUES(store_name_en),
      store_name_ka = VALUES(store_name_ka),
      phone = VALUES(phone),
      email = VALUES(email),
      address_en = VALUES(address_en),
      address_ka = VALUES(address_ka),
      instagram_url = VALUES(instagram_url),
      facebook_url = VALUES(facebook_url),
      tiktok_url = VALUES(tiktok_url),
      footer_text_en = VALUES(footer_text_en),
      footer_text_ka = VALUES(footer_text_ka)
    `,
    [
      settings.store_name_en,
      settings.store_name_ka,
      settings.phone,
      settings.email,
      settings.address_en,
      settings.address_ka,
      settings.instagram_url,
      settings.facebook_url,
      settings.tiktok_url,
      settings.footer_text_en,
      settings.footer_text_ka,
    ],
  );
}

module.exports = {
  findPublicStoreSettings,
  findAdminStoreSettings,
  upsertStoreSettings,
};
