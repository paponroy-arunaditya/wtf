import mongoose from "mongoose";

// Owner-created orders (walk-in / phone / WhatsApp). Deliberately separate
// from customer Orders: no customer account, address or tracking pipeline —
// the feed carries ONE check only, Pending or Completed (restaurant words).
// Cash only, like everything at WTF. Completed = cash collected, so revenue
// counts then (same rule as delivered customer orders).
export const CUSTOM_ORDER_SOURCES = ["walk_in", "phone", "whatsapp", "delivery"];
export const CUSTOM_ORDER_STATUSES = ["pending", "completed"];

const customItemSchema = new mongoose.Schema(
  {
    // Set for menu items; null for one-off custom items.
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem", default: null },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    name: { type: String, required: true, maxlength: 80 },
    variantLabel: { type: String, default: "", maxlength: 40 },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
    isCustom: { type: Boolean, default: false },
  },
  { _id: false }
);

const customOrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, required: true },
    source: { type: String, enum: CUSTOM_ORDER_SOURCES, default: "walk_in" },
    items: { type: [customItemSchema], validate: (v) => v.length > 0 },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    customerName: { type: String, default: "", maxlength: 80 },
    customerPhone: { type: String, default: "", maxlength: 20 },
    note: { type: String, default: "", maxlength: 300 },
    status: { type: String, enum: CUSTOM_ORDER_STATUSES, default: "pending", index: true },
    completedAt: { type: Date, default: null },
    paymentMethod: { type: String, enum: ["cash"], default: "cash" },
    paymentStatus: { type: String, enum: ["pending", "paid"], default: "pending" },
  },
  { timestamps: true }
);

export default mongoose.model("CustomOrder", customOrderSchema);
