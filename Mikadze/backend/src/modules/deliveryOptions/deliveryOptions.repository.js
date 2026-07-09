const pool = require("../../config/db");

function deliveryOptionSelectFields(alias = "d") {
  return `
    ${alias}.id,
    ${alias}.name_en,
    ${alias}.name_ka,
    ${alias}.description_en,
    ${alias}.description_ka,
    ${alias}.price_gel,
    ${alias}.is_active,
    ${alias}.sort_order,
    ${alias}.created_at,
    ${alias}.updated_at
  `;
}

async function findPublicDeliveryOptions() {
  const [rows] = await pool.query(`
    SELECT
      ${deliveryOptionSelectFields("d")}
    FROM delivery_options d
    WHERE d.is_active = 1
    ORDER BY d.sort_order ASC, d.price_gel ASC, d.id ASC
  `);

  return rows;
}

async function findAdminDeliveryOptions() {
  const [rows] = await pool.query(`
    SELECT
      ${deliveryOptionSelectFields("d")}
    FROM delivery_options d
    ORDER BY d.sort_order ASC, d.id ASC
  `);

  return rows;
}

async function findAdminDeliveryOptionById(id) {
  const [rows] = await pool.query(
    `
    SELECT
      ${deliveryOptionSelectFields("d")}
    FROM delivery_options d
    WHERE d.id = ?
    LIMIT 1
    `,
    [id],
  );

  return rows[0] || null;
}

async function createDeliveryOption(data) {
  const [result] = await pool.query(
    `
    INSERT INTO delivery_options (
      name_en,
      name_ka,
      description_en,
      description_ka,
      price_gel,
      is_active,
      sort_order
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      data.name_en,
      data.name_ka,
      data.description_en,
      data.description_ka,
      data.price_gel,
      data.is_active,
      data.sort_order,
    ],
  );

  return findAdminDeliveryOptionById(result.insertId);
}

async function updateDeliveryOption(id, data) {
  const [result] = await pool.query(
    `
    UPDATE delivery_options
    SET
      name_en = ?,
      name_ka = ?,
      description_en = ?,
      description_ka = ?,
      price_gel = ?,
      is_active = ?,
      sort_order = ?
    WHERE id = ?
    `,
    [
      data.name_en,
      data.name_ka,
      data.description_en,
      data.description_ka,
      data.price_gel,
      data.is_active,
      data.sort_order,
      id,
    ],
  );

  return result.affectedRows;
}

async function softDeleteDeliveryOption(id) {
  const [result] = await pool.query(
    `
    UPDATE delivery_options
    SET is_active = 0
    WHERE id = ?
    `,
    [id],
  );

  return result.affectedRows;
}

module.exports = {
  findPublicDeliveryOptions,
  findAdminDeliveryOptions,
  findAdminDeliveryOptionById,
  createDeliveryOption,
  updateDeliveryOption,
  softDeleteDeliveryOption,
};
