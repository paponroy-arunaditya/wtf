import { ApiError } from "../utils/ApiError.js";
import { MAX_ADDRESSES } from "../models/Customer.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const updateWhatsapp = asyncHandler(async (req, res) => {
  const { whatsappNumber, altWhatsappNumber } = req.body;
  if (altWhatsappNumber && altWhatsappNumber === whatsappNumber) {
    throw new ApiError(400, "The two numbers must be different");
  }
  req.customer.whatsappNumber = whatsappNumber;
  req.customer.altWhatsappNumber = altWhatsappNumber || undefined;
  await req.customer.save();
  res.json({ success: true, customer: req.customer });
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
