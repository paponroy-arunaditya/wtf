// src/app.js
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { requireCustomHeader } from "./middleware/csrf.js";

const isProd = process.env.NODE_ENV === "production";
const app = express();
app.disable("x-powered-by");

// Only trust X-Forwarded-For when explicitly deployed behind a known
// reverse proxy (TRUST_PROXY=1). Otherwise clients could rotate the
// header to bypass IP rate limits.
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set("trust proxy", Number.isFinite(hops) && hops > 0 ? hops : 1);
}

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: "same-site" },
    // HSTS only makes sense over production HTTPS.
    hsts: isProd ? undefined : false,
  })
);

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// Clean 403 for disallowed browser origins (no stack traces in logs).
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ success: false, message: "Origin not allowed" });
  }
  return next();
});
app.use(
  cors({
    origin: (origin, callback) =>
      callback(null, !origin || allowedOrigins.includes(origin)),
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use("/api", requireCustomHeader);

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true, message: "Restaurant API is running" });
});

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

export default app;
