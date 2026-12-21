// CSRF defence for cookie-authenticated mutations: require a custom
// header that a cross-site HTML form / simple request cannot set.
// The client (axios) sends X-Requested-With on every request; any
// other API client must do the same for POST/PATCH/PUT/DELETE.
import { ApiError } from "../utils/ApiError.js";

const MUTATING = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export const requireCustomHeader = (req, res, next) => {
  if (!MUTATING.has(req.method)) return next();
  if (req.headers["x-requested-with"] !== "XMLHttpRequest") {
    return next(
      new ApiError(403, "Missing X-Requested-With header (CSRF protection)")
    );
  }
  return next();
};
