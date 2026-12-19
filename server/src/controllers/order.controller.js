import Order from "../models/Order.js";
import MenuItem from "../models/MenuItem.js";
import { buildOrderItems, generateOrderNumber } from "../services/order.service.js";
import { ApiError } from "../utils/ApiError.js";
import { assertOpen } from "../utils/businessHours.js";
import { calculateBill, getShopLocation, haversineKm } from "../utils/pricing.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const ONGOING = ["pending", "accepted", "preparing", "out_for_delivery"];

export const createOrder = asyncHandler(async (req, res) => {
  assertOpen(); // 11 AM – 10 PM IST, enforced server-side

  const c = req.customer;
  if (!c.profileComplete) throw new ApiError(400, "Complete your profile (WhatsApp number and age confirmation) first");

  const { items: cart, addressId, whatsappNumber, note } = req.body;

  const address = addressId
    ? c.addresses.id(addressId)
    : c.addresses.find((a) => a.isDefault) || c.addresses[0];
  if (!address) throw new ApiError(400, "Add a delivery address first");

  const phone = whatsappNumber || c.whatsappNumber;
  if (![c.whatsappNumber, c.altWhatsappNumber].includes(phone)) {
    throw new ApiError(400, "WhatsApp number must be one of your saved numbers");
  }

  // Delivery fee is distance-based, so the address needs a map pin.
  const distanceKm = haversineKm(getShopLocation(), address);
  if (distanceKm == null) {
    throw new ApiError(
      400,
      "This address has no map pin yet — edit it on the map so we can calculate the delivery charge (free within 1.5 km, ₹16/km beyond)."
    );
  }

  const { items, subtotal } = await buildOrderItems(cart);
  const bill = calculateBill(subtotal, distanceKm);
  const { deliveryFee, discount, total } = bill;

  const order = await Order.create({
    customer: c._id,
    orderNumber: generateOrderNumber(),
    items,
    subtotal,
    deliveryFee,
    distanceKm: bill.distanceKm,
    discount,
    total,
    address: {
      label: address.label,
      house: address.house,
      line1: address.line1,
      area: address.area,
      landmark: address.landmark,
      pincode: address.pincode,
      lat: address.lat,
      lng: address.lng,
    },
    whatsappNumber: phone,
    note,
    paymentMethod: "cod", // Cash on Delivery only
    paymentStatus: "pay_later", // owner collects cash when he delivers
    status: "pending",
    statusHistory: [{ status: "pending" }],
  });

  res.status(201).json({ success: true, order });
});

export const listOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ customer: req.customer._id }).sort({ createdAt: -1 }).lean();
  const ongoing = orders.filter((o) => ONGOING.includes(o.status));
  const past = orders.filter((o) => !ONGOING.includes(o.status));
  res.json({ success: true, ongoing, past });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.customer._id }).lean();
  if (!order) throw new ApiError(404, "Order not found");
  res.json({ success: true, order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  // Atomic: succeeds only if still pending, so it cannot race with the owner accepting
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, customer: req.customer._id, status: "pending" },
    { $set: { status: "cancelled" }, $push: { statusHistory: { status: "cancelled", at: new Date() } } },
    { returnDocument: "after" }
  );
  if (!order) {
    const exists = await Order.exists({ _id: req.params.id, customer: req.customer._id });
    if (!exists) throw new ApiError(404, "Order not found");
    throw new ApiError(400, "Order can only be cancelled before the restaurant accepts it");
  }
  res.json({ success: true, order });
});

export const reorder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, customer: req.customer._id }).lean();
  if (!order) throw new ApiError(404, "Order not found");

  const menuItems = await MenuItem.find({ _id: { $in: order.items.map((i) => i.menuItem) } });
  const byId = new Map(menuItems.map((m) => [m._id.toString(), m]));

  const cart = [];
  const unavailable = [];
  for (const i of order.items) {
    const m = byId.get(i.menuItem.toString());
    const v = m?.variants.id(i.variantId);
    if (!m || !m.isAvailable || !v) {
      unavailable.push({ name: i.name, variantLabel: i.variantLabel });
      continue;
    }
    cart.push({
      itemId: m._id, variantId: v._id, name: m.name,
      variantLabel: v.label, price: v.price, qty: i.qty,
    });
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  res.json({ success: true, cart, subtotal, unavailable });
});
