import Order from "../models/Order.js";
import MenuItem from "../models/MenuItem.js";
import CustomOrder from "../models/CustomOrder.js";
import {
  MAX_ORDER_LINES, MAX_QTY_PER_LINE, MAX_TOTAL_UNITS, MAX_ORDER_SUBTOTAL,
} from "../utils/orderLimits.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getShopSettings,
  updateShopSettings,
} from "../services/shopSettings.service.js";

// ---- Shop settings ---------------------------------------------------------
export const getSettings = asyncHandler(async (req, res) => {
  res.json({ success: true, settings: await getShopSettings() });
});

export const patchSettings = asyncHandler(async (req, res) => {
  const current = await getShopSettings();
  const merged = { ...current, ...req.body };
  if (merged.closeHour <= merged.openHour) {
    throw new ApiError(400, "closeHour must be after openHour");
  }
  const settings = await updateShopSettings(req.body);
  res.json({ success: true, settings });
});

// ---- Order desk ------------------------------------------------------------
const FILTERS = {
  new: ["pending"],
  active: ["accepted", "preparing", "out_for_delivery"],
  completed: ["delivered"],
  rejected: ["rejected", "cancelled"],
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listOwnerOrders = asyncHandler(async (req, res) => {
  const filterName = FILTERS[req.query.filter] ? req.query.filter : "all";
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const offset = Math.max(0, Number(req.query.offset) || 0);
  const filter = {};
  if (filterName !== "all") filter.status = { $in: FILTERS[filterName] };
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).slice(0, 60)), "i");
    filter.$or = [{ orderNumber: rx }, { whatsappNumber: rx }];
  }
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .populate("customer", "firstName lastName email whatsappNumber")
      .lean(),
    Order.countDocuments(filter),
  ]);
  res.json({
    success: true,
    orders,
    pagination: { limit, offset, total, hasMore: offset + orders.length < total },
  });
});

export const getOwnerOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate("customer", "firstName lastName email whatsappNumber")
    .lean();
  if (!order) throw new ApiError(404, "Order not found");
  res.json({ success: true, order });
});

// Valid owner transitions. No skipping, no going backwards, reject only
// before preparing. Customer cancel (pending only) is separate.
const TRANSITIONS = {
  pending: ["accepted", "rejected"],
  accepted: ["preparing", "rejected"],
  preparing: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
  rejected: [],
};

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const existing = await Order.findById(req.params.id).lean();
  if (!existing) throw new ApiError(404, "Order not found");
  if (!TRANSITIONS[existing.status]?.includes(status)) {
    throw new ApiError(
      400,
      `Cannot move an order from ${existing.status} to ${status}`
    );
  }
  const set = { status };
  if (status === "rejected") set.rejectionReason = reason || "";
  if (status === "delivered") {
    // Revenue counts on delivery: cash is collected at the door (COD).
    set.paymentStatus = "paid";
    set.collectedAt = new Date();
  }
  // Atomic on the expected current status, so double-taps/races fail clean.
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: existing.status },
    {
      $set: set,
      $push: { statusHistory: { status, at: new Date(), actor: "owner" } },
    },
    { returnDocument: "after" }
  );
  if (!order) throw new ApiError(409, "Order status changed — refresh and retry");
  res.json({ success: true, order });
});

export const markCashCollected = asyncHandler(async (req, res) => {
  const existing = await Order.findById(req.params.id).lean();
  if (!existing) throw new ApiError(404, "Order not found");
  if (existing.status !== "delivered") {
    throw new ApiError(400, "Cash is collected on delivery — deliver the order first");
  }
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: "delivered" },
    {
      $set: {
        paymentStatus: "paid",
        collectedAt: existing.collectedAt || new Date(),
      },
    },
    { returnDocument: "after" }
  );
  res.json({ success: true, order });
});

// ---- Today summary (Asia/Kolkata day) --------------------------------------
function kolkataDayRange(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  // IST midnight = 18:30 UTC the previous day.
  const start = new Date(Date.UTC(get("year"), get("month") - 1, get("day")) - 5.5 * 3600e3);
  return { start, end: new Date(start.getTime() + 24 * 3600e3) };
}

export const ownerSummary = asyncHandler(async (req, res) => {
  const { start, end } = kolkataDayRange();
  const [today, pendingCount, activeCount, customToday, customCompleted, customPendingCount] =
    await Promise.all([
      Order.find({ createdAt: { $gte: start, $lt: end } }).lean(),
      Order.countDocuments({ status: "pending" }),
      Order.countDocuments({ status: { $in: FILTERS.active } }),
      CustomOrder.find({ createdAt: { $gte: start, $lt: end } }).lean(),
      // Custom revenue counts when Completed (cash collected), even if the
      // order was created on an earlier day.
      CustomOrder.find({ status: "completed", completedAt: { $gte: start, $lt: end } }).lean(),
      CustomOrder.countDocuments({ status: "pending" }),
    ]);
  const delivered = today.filter((o) => o.status === "delivered");
  res.json({
    success: true,
    summary: {
      ordersToday: today.length + customToday.length,
      customOrdersToday: customToday.length,
      // Revenue counts on delivery / completion (cash collected then).
      revenueToday:
        delivered.reduce((s, o) => s + (o.total || 0), 0) +
        customCompleted.reduce((s, o) => s + (o.total || 0), 0),
      deliveryFeesToday:
        delivered.reduce((s, o) => s + (o.deliveryFee || 0), 0) +
        customCompleted.reduce((s, o) => s + (o.deliveryFee || 0), 0),
      completedToday: delivered.length + customCompleted.length,
      pendingCount,
      activeCount,
      customPendingCount,
    },
  });
});

// ---- Custom orders (owner-created; Pending / Completed only) ---------------
export const listCustomOrders = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 30));
  const offset = Math.max(0, Number(req.query.offset) || 0);
  const filter = {};
  if (["pending", "completed"].includes(req.query.status)) filter.status = req.query.status;
  const [orders, total] = await Promise.all([
    CustomOrder.find(filter).sort({ createdAt: -1 }).skip(offset).limit(limit).lean(),
    CustomOrder.countDocuments(filter),
  ]);
  res.json({
    success: true,
    orders,
    pagination: { limit, offset, total, hasMore: offset + orders.length < total },
  });
});

export const createCustomOrder = asyncHandler(async (req, res) => {
  const { source, items: lines, customerName, customerPhone, note } = req.body;
  const deliveryFee = Math.round(req.body.deliveryFee || 0);
  const discount = Math.round(req.body.discount || 0);
  if (lines.length > MAX_ORDER_LINES) {
    throw new ApiError(400, `Too many lines (max ${MAX_ORDER_LINES})`);
  }
  // Resolve menu lines server-side (price/name snapshot from the menu,
  // never trusted from the client); one-off lines keep owner-set price.
  const menuIds = [...new Set(lines.filter((l) => l.menuItem).map((l) => l.menuItem))];
  const menuItems = menuIds.length
    ? await MenuItem.find({ _id: { $in: menuIds }, isDeleted: { $ne: true } }).lean()
    : [];
  const byId = new Map(menuItems.map((m) => [String(m._id), m]));
  const items = lines.map((line) => {
    if (line.qty > MAX_QTY_PER_LINE) {
      throw new ApiError(400, `Quantity per line is capped at ${MAX_QTY_PER_LINE}`);
    }
    if (!line.menuItem) {
      return { menuItem: null, variantId: null, name: line.name, variantLabel: "",
        price: Math.round(line.price), qty: line.qty, isCustom: true };
    }
    const item = byId.get(String(line.menuItem));
    if (!item) throw new ApiError(400, "A menu item in this order no longer exists");
    const variant = (item.variants || []).find((v) => String(v._id) === String(line.variantId));
    if (!variant) throw new ApiError(400, `Variant not found for ${item.name}`);
    return { menuItem: item._id, variantId: variant._id, name: item.name,
      variantLabel: variant.label, price: variant.price, qty: line.qty, isCustom: false };
  });
  const totalUnits = items.reduce((s, i) => s + i.qty, 0);
  if (totalUnits > MAX_TOTAL_UNITS) {
    throw new ApiError(400, `Total units capped at ${MAX_TOTAL_UNITS}`);
  }
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  if (subtotal > MAX_ORDER_SUBTOTAL) {
    throw new ApiError(400, `Custom order subtotal capped at ₹${MAX_ORDER_SUBTOTAL}`);
  }
  if (discount > subtotal + deliveryFee) {
    throw new ApiError(400, "Discount cannot exceed the bill");
  }
  const order = await CustomOrder.create({
    orderNumber: `CUST-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    source, items, subtotal, deliveryFee, discount,
    total: subtotal + deliveryFee - discount,
    customerName: customerName || "", customerPhone: customerPhone || "",
    note: note || "", status: "pending",
  });
  res.status(201).json({ success: true, order });
});

// One check only: Pending <-> Completed (undo allowed). Completing marks
// cash collected; reopening reverses it.
export const updateCustomOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const existing = await CustomOrder.findById(req.params.id).lean();
  if (!existing) throw new ApiError(404, "Custom order not found");
  const order = await CustomOrder.findOneAndUpdate(
    { _id: req.params.id, status: existing.status },
    { $set: status === "completed"
        ? { status, completedAt: new Date(), paymentStatus: "paid" }
        : { status, completedAt: null, paymentStatus: "pending" } },
    { returnDocument: "after" }
  );
  if (!order) throw new ApiError(409, "Custom order changed — refresh and retry");
  res.json({ success: true, order });
});


// ---- Menu management -------------------------------------------------------
const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const normalizeMenuPatch = (body) => {
  const patch = { ...body };
  if (patch.displayOrder !== undefined && patch.sortOrder === undefined) {
    patch.sortOrder = patch.displayOrder;
  }
  delete patch.displayOrder;
  if (patch.name) patch.slug = slugify(patch.name);
  return patch;
};

export const listOwnerMenu = asyncHandler(async (req, res) => {
  const items = await MenuItem.find({ isDeleted: { $ne: true } })
    .sort({ sortOrder: 1 })
    .lean();
  res.json({ success: true, items });
});

export const createMenuItem = asyncHandler(async (req, res) => {
  const data = normalizeMenuPatch(req.body);
  const clash = await MenuItem.findOne({
    $or: [{ name: data.name }, { slug: data.slug }],
  }).lean();
  if (clash) throw new ApiError(409, "A menu item with this name already exists");
  const item = await MenuItem.create(data);
  res.status(201).json({ success: true, item });
});

export const updateMenuItem = asyncHandler(async (req, res) => {
  const patch = normalizeMenuPatch(req.body);
  if (patch.name) {
    const clash = await MenuItem.findOne({
      _id: { $ne: req.params.id },
      $or: [{ name: patch.name }, { slug: patch.slug }],
    }).lean();
    if (clash) throw new ApiError(409, "A menu item with this name already exists");
  }
  const item = await MenuItem.findOneAndUpdate(
    { _id: req.params.id, isDeleted: { $ne: true } },
    { $set: patch },
    { returnDocument: "after", runValidators: true }
  );
  if (!item) throw new ApiError(404, "Item not found");
  res.json({ success: true, item });
});

export const setMenuAvailability = asyncHandler(async (req, res) => {
  const item = await MenuItem.findOneAndUpdate(
    { _id: req.params.id, isDeleted: { $ne: true } },
    { $set: { isAvailable: req.body.isAvailable } },
    { returnDocument: "after", runValidators: true }
  );
  if (!item) throw new ApiError(404, "Item not found");
  res.json({ success: true, item });
});

// Soft delete: hidden from menu/ordering, old orders keep their snapshot.
export const deleteMenuItem = asyncHandler(async (req, res) => {
  const item = await MenuItem.findOneAndUpdate(
    { _id: req.params.id, isDeleted: { $ne: true } },
    { $set: { isDeleted: true, isAvailable: false } },
    { returnDocument: "after" }
  );
  if (!item) throw new ApiError(404, "Item not found");
  res.json({ success: true, item });
});
