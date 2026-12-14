import jwt from "jsonwebtoken";
import Customer from "../models/Customer.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { signCustomerToken, setCustomerCookie } from "../services/token.service.js";

const readToken = (req) => {
  const header = req.headers.authorization;
  return (
    req.cookies?.customer_token ||
    (header?.startsWith("Bearer ") ? header.slice(7) : null)
  );
};

export const requireCustomer = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw new ApiError(401, "Not authenticated");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, "Invalid or expired token");
  }
  if (payload.role !== "customer") throw new ApiError(403, "Forbidden");

  const customer = await Customer.findById(payload.sub);
  if (!customer) throw new ApiError(401, "Account not found");

  setCustomerCookie(res, signCustomerToken(customer)); // sliding renewal
  req.customer = customer;
  next();
});

export const optionalCustomer = asyncHandler(async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (payload.role === "customer") {
        req.customer = await Customer.findById(payload.sub);
      }
    } catch {
      /* treated as guest */
    }
  }
  next();
});
