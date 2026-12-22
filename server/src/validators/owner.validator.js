import { z } from "zod";

export const settingsSchema = z
  .object({
    shopName: z.string().trim().min(1).max(80).optional(),
    address: z.string().trim().max(300).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    isOpen: z.boolean().optional(),
    openHour: z.number().int().min(0).max(23).optional(),
    closeHour: z.number().int().min(1).max(24).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" })
  .refine(
    (v) => v.openHour === undefined || v.closeHour === undefined || v.closeHour > v.openHour,
    { message: "closeHour must be after openHour" }
  );

export const orderStatusSchema = z.object({
  status: z.enum([
    "accepted", "preparing", "out_for_delivery", "delivered", "rejected",
  ]),
  reason: z.string().trim().max(300).optional(),
});

const variant = z.object({
  label: z.string().trim().min(1).max(40),
  price: z.number().min(0).max(100000),
});

const menuFields = {
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
  category: z.string().trim().min(1).max(50),
  image: z.string().trim().max(500).optional(),
  variants: z.array(variant).min(1).max(10),
  isAvailable: z.boolean().optional(),
  isVeg: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  sortOrder: z.number().int().min(-1000).max(10000).optional(),
  displayOrder: z.number().int().min(-1000).max(10000).optional(), // alias
};

export const menuCreateSchema = z.object(menuFields);
export const menuUpdateSchema = z
  .object(Object.fromEntries(Object.entries(menuFields).map(([k, v]) => [k, v.optional()])))
  .refine((v) => Object.keys(v).length > 0, { message: "Nothing to update" });

export const availabilitySchema = z.object({ isAvailable: z.boolean() });

// Custom orders: menu lines (menuItem+variantId) and/or one-off lines
// (name+price). Caps are enforced in the controller (orderLimits).
const customMenuLine = z.object({
  menuItem: z.string().min(1).max(64),
  variantId: z.string().min(1).max(64),
  qty: z.number().int().min(1).max(50),
});
const customOneOffLine = z.object({
  name: z.string().trim().min(1).max(80),
  price: z.number().min(0).max(100000),
  qty: z.number().int().min(1).max(50),
});
export const customOrderCreateSchema = z.object({
  source: z.enum(["walk_in", "phone", "whatsapp", "delivery"]).default("walk_in"),
  items: z.array(z.union([customMenuLine, customOneOffLine])).min(1).max(20),
  customerName: z.string().trim().max(80).optional(),
  customerPhone: z.string().trim().max(20).optional(),
  note: z.string().trim().max(300).optional(),
  deliveryFee: z.number().min(0).max(10000).optional(),
  discount: z.number().min(0).max(100000).optional(),
});
export const customOrderStatusSchema = z.object({
  status: z.enum(["pending", "completed"]),
});
