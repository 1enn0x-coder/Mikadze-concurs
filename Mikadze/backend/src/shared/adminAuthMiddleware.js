const jwt = require("jsonwebtoken");

const env = require("../config/env");
const pool = require("../config/db");

async function protectAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, token missing",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (!decoded?.adminId) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, invalid token",
      });
    }

    const [rows] = await pool.query(
      `
      SELECT id, email, name, is_active
      FROM admins
      WHERE id = ?
      LIMIT 1
      `,
      [decoded.adminId],
    );

    const admin = rows[0];

    if (!admin || Number(admin.is_active) !== 1) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, admin inactive",
      });
    }

    req.admin = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Not authorized, invalid token",
    });
  }
}

module.exports = {
  protectAdmin,
};
