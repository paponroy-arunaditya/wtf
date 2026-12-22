import jwt from "jsonwebtoken";
import Customer from "../models/Customer.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getJwtSecret } from "../config/env.js";
import {
  signCustomerToken,
  setCustomerCookie,
  RENEW_WITHIN_MS,
} from "../services/token.service.js";

const readToken = (req) => {
  const header = req.headers.authorization;
  return (
    req.cookies?.customer_token ||
    (header?.startsWith("Bearer ") ? header.slice(7) : null)
  );
};

async function authenticate(req) {
  const token = readToken(req);
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
  if (payload.role !== "customer") return null;
  const customer = await Customer.findById(payload.sub);
  if (!customer) return null;
  // Revocation: logout bumps tokenVersion, invalidating older tokens.
  if ((payload.tv || 0) !== (customer.tokenVersion || 0)) return null;
  return { customer, payload };
}

// Shared by requireCustomer and requireOwner. Returns {customer, payload}
// or null; renews the cookie only when the token is near expiry.
export async function authenticateCustomer(req, res) {
  if (!readToken(req)) return null;
  const auth = await authenticate(req);
  if (!auth) return null;
  if (res && auth.payload.exp && auth.payload.exp * 1000 - Date.now() < RENEW_WITHIN_MS) {
    setCustomerCookie(res, signCustomerToken(auth.customer));
  }
  return auth;
}

export const requireCustomer = asyncHandler(async (req, res, next) => {
  if (!readToken(req)) throw new ApiError(401, "Not authenticated");
  const auth = await authenticateCustomer(req, res);
  if (!auth) throw new ApiError(401, "Invalid or expired token");
  req.customer = auth.customer;
  next();
});

export const optionalCustomer = asyncHandler(async (req, res, next) => {
  const auth = await authenticate(req).catch(() => null);
  if (auth) req.customer = auth.customer;
  next();
});
