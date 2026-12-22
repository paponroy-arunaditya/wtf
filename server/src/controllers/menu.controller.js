import MenuItem from "../models/MenuItem.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getMenu = asyncHandler(async (req, res) => {
  const items = await MenuItem.find({ isDeleted: { $ne: true } }).sort({ sortOrder: 1 }).lean();

  const grouped = new Map();
  for (const item of items) {
    if (!grouped.has(item.category)) grouped.set(item.category, []);
    grouped.get(item.category).push(item);
  }

  const categories = [...grouped].map(([name, items]) => ({ name, items }));
  res.json({ success: true, categories });
});

export const getMenuItem = asyncHandler(async (req, res) => {
  const item = await MenuItem.findOne({ slug: req.params.slug, isDeleted: { $ne: true } }).lean();
  if (!item) throw new ApiError(404, "Item not found");
  res.json({ success: true, item });
});
