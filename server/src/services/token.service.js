import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/env.js";

const isProd = process.env.NODE_ENV === "production";
// 7-day sessions (was 30d with sliding renewal on every request).
export const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// Renew only when less than a day of life remains.
export const RENEW_WITHIN_MS = 24 * 60 * 60 * 1000;

const sameSite = () => {
  const v = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
  return ["lax", "strict", "none"].includes(v) ? v : "lax";
};

export const signCustomerToken = (customer) =>
  jwt.sign(
    {
      sub: customer._id.toString(),
      role: "customer",
      tv: customer.tokenVersion || 0, // bumped on logout -> revokes old tokens
    },
    getJwtSecret(),
    { expiresIn: "7d" }
  );

export const setCustomerCookie = (res, token) => {
  res.cookie("customer_token", token, {
    httpOnly: true,
    secure: isProd,
    // Lax by default (same-site deployment). Set COOKIE_SAMESITE=none
    // only if client and API are on different sites over HTTPS; the
    // X-Requested-With CSRF check still applies to mutations.
    sameSite: sameSite(),
    maxAge: TOKEN_TTL_MS,
  });
};

export const clearCustomerCookie = (res) => {
  res.clearCookie("customer_token", {
    httpOnly: true,
    secure: isProd,
    sameSite: sameSite(),
  });
};
