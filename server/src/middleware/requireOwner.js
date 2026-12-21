import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authenticateCustomer } from "./requireCustomer.js";
import { isOwnerEmail } from "../utils/owner.js";

// Owner APIs: must be logged in (regular OTP session) AND the account
// email must equal OWNER_EMAIL from server/.env, re-checked per request.
// A normal customer token gets 403; no token gets 401.
export const requireOwner = asyncHandler(async (req, res, next) => {
  const auth = await authenticateCustomer(req, res);
  if (!auth) throw new ApiError(401, "Not authenticated");
  if (!isOwnerEmail(auth.customer.email)) {
    throw new ApiError(403, "Owner access only");
  }
  req.customer = auth.customer;
  req.isOwner = true;
  next();
});
