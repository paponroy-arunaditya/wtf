import mongoose from "mongoose";

const variantSchema = new mongoose.Schema({
  label: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
});

const menuItemSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    variants: {
      type: [variantSchema],
      validate: (v) => v.length > 0,
    },
    isAvailable: { type: Boolean, default: true },
    // Soft delete: owner-deleted items disappear from menu/ordering but
    // old orders (which snapshot name/price) stay intact.
    isDeleted: { type: Boolean, default: false },
    isVeg: { type: Boolean, default: true },
    isBestseller: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("MenuItem", menuItemSchema);
