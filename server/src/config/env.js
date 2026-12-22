// Startup config validation — fail fast instead of running insecurely.
// Called from server.js (and seed script) before connecting/listening.
const PLACEHOLDER_SECRETS = new Set([
  "change-me-to-a-long-random-string",
  "your-app-password",
  "secret",
  "changeme",
]);

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET || "";
  if (!secret || secret.length < 32 || PLACEHOLDER_SECRETS.has(secret)) {
    throw new Error(
      "JWT_SECRET must be set to a random string of at least 32 characters " +
        "(generate one with: openssl rand -hex 32). Refusing to start with a weak/placeholder secret."
    );
  }
  return secret;
}

export function validateEnv() {
  const isProd = process.env.NODE_ENV === "production";
  const problems = [];

  try {
    getJwtSecret();
  } catch (e) {
    problems.push(e.message);
  }
  if (!process.env.MONGO_URI) problems.push("MONGO_URI is required.");
  if (isProd && !process.env.CORS_ORIGINS) {
    problems.push("CORS_ORIGINS is required in production (comma-separated client origins).");
  }
  if (isProd && (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD ||
      PLACEHOLDER_SECRETS.has(process.env.GMAIL_APP_PASSWORD))) {
    problems.push("GMAIL_USER and a real GMAIL_APP_PASSWORD are required in production (email OTP).");
  }
  for (const key of ["SHOP_LAT", "SHOP_LNG"]) {
    if (process.env[key] && !Number.isFinite(Number(process.env[key]))) {
      problems.push(`${key} must be a number.`);
    }
  }
  // OWNER_EMAIL: the one email that gets owner access via the regular
  // OTP login. Optional (unset = owner access disabled, fail closed),
  // but must be a valid email when set.
  if (process.env.OWNER_EMAIL &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.OWNER_EMAIL.trim())) {
    problems.push("OWNER_EMAIL must be a valid email address.");
  }
  const sameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
  if (!["lax", "strict", "none"].includes(sameSite)) {
    problems.push("COOKIE_SAMESITE must be lax, strict, or none.");
  }
  if (sameSite === "none" && !isProd) {
    problems.push("COOKIE_SAMESITE=none requires production HTTPS (Secure cookie).");
  }

  if (problems.length) {
    throw new Error(`Invalid server configuration:\n- ${problems.join("\n- ")}`);
  }
}
