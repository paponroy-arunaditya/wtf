import { ApiError } from "../utils/ApiError.js";
import { issueOtp, consumeOtp } from "../services/otp.service.js";
import { MAX_ADDRESSES } from "../models/Customer.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { serializeCustomer } from "../utils/owner.js";

// Changing WhatsApp numbers requires an OTP sent to the account email,
// so a stolen session alone cannot hijack the order contact number.
// Step 1: PATCH /profile/whatsapp -> sends OTP, returns verificationRequired.
// Step 2: POST /profile/whatsapp/verify { otp } -> applies the change.
export const updateWhatsapp = asyncHandler(async (req, res) => {
  const { whatsappNumber, altWhatsappNumber } = req.body;
  if (altWhatsappNumber && altWhatsappNumber === whatsappNumber) {
    throw new ApiError(400, "The two numbers must be different");
  }
  const unchanged =
    whatsappNumber === req.customer.whatsappNumber &&
    (altWhatsappNumber || undefined) === (req.customer.altWhatsappNumber || undefined);
  if (unchanged) {
    return res.json({ success: true, verificationRequired: false, customer: serializeCustomer(req.customer) });
  }
  await issueOtp(req.customer.email, "whatsapp_change", {
    pendingWhatsapp: {
      whatsappNumber,
      altWhatsappNumber: altWhatsappNumber || undefined,
    },
    throwOnCooldown: true,
  });
  return res.json({
    success: true,
    verificationRequired: true,
    message: "Enter the OTP sent to your email to confirm the number change",
  });
});

export const verifyWhatsapp = asyncHandler(async (req, res) => {
  const { pendingWhatsapp } = await consumeOtp(
    req.customer.email,
    "whatsapp_change",
    req.body.otp
  );
  if (!pendingWhatsapp?.whatsappNumber) {
    throw new ApiError(400, "No pending WhatsApp change. Start the change again");
  }
  req.customer.whatsappNumber = pendingWhatsapp.whatsappNumber;
  req.customer.altWhatsappNumber = pendingWhatsapp.altWhatsappNumber || undefined;
  await req.customer.save();
  res.json({ success: true, customer: serializeCustomer(req.customer) });
});

export const getAddresses = (req, res) => {
  res.json({ success: true, addresses: req.customer.addresses });
};

export const addAddress = asyncHandler(async (req, res) => {
  const c = req.customer;
  if (c.addresses.length >= MAX_ADDRESSES)
    throw new ApiError(400, `Maximum ${MAX_ADDRESSES} addresses allowed`);
  c.addresses.push({ ...req.body, isDefault: c.addresses.length === 0 });
  await c.save();
  res.status(201).json({ success: true, addresses: c.addresses });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const addr = req.customer.addresses.id(req.params.id);
  if (!addr) throw new ApiError(404, "Address not found");
  addr.set(req.body);
  await req.customer.save();
  res.json({ success: true, addresses: req.customer.addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const c = req.customer;
  const addr = c.addresses.id(req.params.id);
  if (!addr) throw new ApiError(404, "Address not found");
  addr.deleteOne();
  if (c.addresses.length && !c.addresses.some((a) => a.isDefault)) {
    c.addresses[0].isDefault = true;
  }
  await c.save();
  res.json({ success: true, addresses: c.addresses });
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const c = req.customer;
  if (!c.addresses.id(req.params.id)) throw new ApiError(404, "Address not found");
  c.addresses.forEach((a) => {
    a.isDefault = a.id === req.params.id;
  });
  await c.save();
  res.json({ success: true, addresses: c.addresses });
});
