import mongoose from "mongoose";

export const ORDER_STATUSES = [
  "pending", "accepted", "preparing", "out_for_delivery", "delivered", "cancelled", "rejected",
];

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: "MenuItem", required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    variantLabel: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    orderNumber: { type: String, unique: true, required: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    subtotal: { type: Number, required: true },
    total: { type: Number, required: true },
    address: {
      label: String,
      line1: { type: String, required: true },
      landmark: String,
    },
    whatsappNumber: { type: String, required: true },
    note: { type: String, default: "", maxlength: 300 },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    statusHistory: [
      { status: String, at: { type: Date, default: Date.now }, _id: false },
    ],
    paymentMethod: { type: String, enum: ["cod"], default: "cod" },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
