const pool = require("../../config/db");

async function findAdminByEmail(email) {
  const [rows] = await pool.query(
    `
    SELECT id, email, password_hash, name, is_active
    FROM admins
    WHERE email = ?
    LIMIT 1
    `,
    [email],
  );

  return rows[0] || null;
}

async function updateLastLoginAt(adminId) {
  await pool.query(
    `
    UPDATE admins
    SET last_login_at = NOW()
    WHERE id = ?
    `,
    [adminId],
  );
}

module.exports = {
  findAdminByEmail,
  updateLastLoginAt,
};
