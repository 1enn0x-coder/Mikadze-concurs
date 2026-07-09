const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const dotenv = require("dotenv");

dotenv.config({
  path: path.join(__dirname, "../.env"),
  quiet: true,
});

function getRequiredEnv(name) {
  const value = process.env[name];

  if (value === undefined || value === null || String(value).trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return String(value).trim();
}

async function run() {
  const sqlFile = process.argv[2];

  if (!sqlFile) {
    console.error("Please provide a SQL file path.");
    console.error("Example: node scripts/runSqlFile.js database/schema.sql");
    process.exit(1);
  }

  const filePath = path.resolve(process.cwd(), sqlFile);

  if (!fs.existsSync(filePath)) {
    console.error(`SQL file not found: ${filePath}`);
    process.exit(1);
  }

  const dbName = getRequiredEnv("DB_NAME");
  const sql = fs.readFileSync(filePath, "utf8");

  const connection = await mysql.createConnection({
    host: getRequiredEnv("DB_HOST"),
    port: Number(process.env.DB_PORT || 3306),
    user: getRequiredEnv("DB_USER"),
    password: process.env.DB_PASSWORD || "",
    multipleStatements: true,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(
        dbName,
      )} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );

    await connection.query(`USE ${mysql.escapeId(dbName)}`);

    await connection.query(sql);

    console.log(`SQL executed successfully: ${sqlFile}`);
  } finally {
    await connection.end();
  }
}

run().catch((error) => {
  console.error("Failed to run SQL file:");
  console.error(error.message);
  process.exit(1);
});
