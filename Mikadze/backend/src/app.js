const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");

const env = require("./config/env");
const corsOptions = require("./config/cors");
const routes = require("./routes");
const notFoundMiddleware = require("./shared/notFoundMiddleware");
const errorMiddleware = require("./shared/errorMiddleware");

const app = express();

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

app.use(cors(corsOptions));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

app.use(
  "/uploads",
  express.static(path.join(__dirname, "..", "uploads"), {
    dotfiles: "deny",
    index: false,
    maxAge: env.NODE_ENV === "production" ? "7d" : 0,
    setHeaders(res) {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

app.use("/api", routes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
