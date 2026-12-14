import MenuItem from "../models/MenuItem.js";
import { ApiError } from "../utils/ApiError.js";

export async function buildOrderItems(cartItems) {
  const ids = [...new Set(cartItems.map((c) => c.itemId))];
  const menuItems = await MenuItem.find({ _id: { $in: ids } });
  const byId = new Map(menuItems.map((m) => [m._id.toString(), m]));

  const items = [];
  for (const c of cartItems) {
    const m = byId.get(c.itemId);
    if (!m) throw new ApiError(400, "An item in your cart no longer exists");
    if (!m.isAvailable) throw new ApiError(400, `${m.name} is currently unavailable`);
    const v = m.variants.id(c.variantId);
    if (!v) throw new ApiError(400, `Invalid option for ${m.name}`);

    items.push({
      menuItem: m._id,
      variantId: v._id,
      name: m.name,
      variantLabel: v.label,
      price: v.price,
      qty: c.qty,
    });
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  return { items, subtotal };
}

export function generateOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `WTF-${ymd}-${rand}`;
}
