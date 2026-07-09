require("dotenv").config({ quiet: true });

const bcrypt = require("bcrypt");
const pool = require("../src/config/db");

async function setupInitialAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL;
    const plainPassword = process.env.ADMIN_PASSWORD;
    const name = process.env.ADMIN_NAME || "Admin";

    if (!email || !plainPassword) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required in .env");
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new Error("ADMIN_EMAIL must be a valid email address.");
    }

    if (plainPassword.length < 12) {
      throw new Error("ADMIN_PASSWORD must be at least 12 characters long.");
    }

    const [existingAdmins] = await pool.query(`
      SELECT id, email
      FROM admins
      ORDER BY id ASC
      LIMIT 1
    `);

    if (existingAdmins.length > 0) {
      console.log(`Single admin already exists: ${existingAdmins[0].email}`);
      return;
    }

    const passwordHash = await bcrypt.hash(plainPassword, 10);

    await pool.query(
      `
      INSERT INTO admins (
        email,
        password_hash,
        name,
        is_active
      )
      VALUES (?, ?, ?, 1)
      `,
      [normalizedEmail, passwordHash, name],
    );

    console.log(`Admin created successfully: ${normalizedEmail}`);
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      console.error(
        "Failed to create admin: only one admin account is allowed.",
      );
    } else {
      console.error("Failed to create admin:", error.message);
    }

    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

setupInitialAdmin();
