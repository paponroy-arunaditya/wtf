import mongoose from "mongoose";

// Owner-created custom orders: menu items + delivery fee, nothing else.
// Deliberately separate
// from customer Orders: no customer account, address or tracking pipeline —
// the feed tracks three restaurant states: Pending -> Served ->
// Cash Collected. Cash only, like everything at WTF. Revenue counts only
// at Cash Collected (same rule as delivered customer orders), not Served.
export const CUSTOM_ORDER_STATUSES = ["pending", "served", "cash_collected"];

const customItemSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem", default: null },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    name: { type: String, required: true, maxlength: 80 },
    variantLabel: { type: String, default: "", maxlength: 40 },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const customOrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true, required: true },
    items: { type: [customItemSchema], validate: (v) => v.length > 0 },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: { type: String, enum: CUSTOM_ORDER_STATUSES, default: "pending", index: true },
    servedAt: { type: Date, default: null },
    cashCollectedAt: { type: Date, default: null },
    // Legacy (pre three-state): status "completed" + completedAt are read
    // as cash_collected / cashCollectedAt by the owner controller.
    completedAt: { type: Date, default: null },
    paymentMethod: { type: String, enum: ["cash"], default: "cash" },
    paymentStatus: { type: String, enum: ["pending", "paid"], default: "pending" },
  },
  { timestamps: true }
);

export default mongoose.model("CustomOrder", customOrderSchema);
