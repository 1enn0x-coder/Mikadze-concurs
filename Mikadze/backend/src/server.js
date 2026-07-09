const app = require("./app");
const env = require("./config/env");
const pool = require("./config/db");

const address =
  env.NODE_ENV === "production"
    ? `port ${env.PORT}`
    : `http://localhost:${env.PORT}`;

const server = app.listen(env.PORT, () => {
  console.log(`MIKADZE API listening on ${address}`);
});

async function shutdown(signal) {
  console.log(`${signal} received. Closing server...`);

  server.close(async () => {
    try {
      await pool.end();
      console.log("Database pool closed.");
      process.exit(0);
    } catch (error) {
      console.error("Error while closing database pool:", error);
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
