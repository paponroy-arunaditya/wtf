import { z } from "zod";
import {
  MAX_ORDER_LINES,
  MAX_QTY_PER_LINE,
  MAX_TOTAL_UNITS,
} from "../utils/orderLimits.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: objectId,
        variantId: objectId,
        qty: z.number().int().min(1).max(MAX_QTY_PER_LINE),
      })
    )
    .min(1, "Cart is empty")
    .max(MAX_ORDER_LINES, `Too many different items (max ${MAX_ORDER_LINES})`)
    .refine(
      (items) => items.reduce((sum, i) => sum + i.qty, 0) <= MAX_TOTAL_UNITS,
      { message: `Too many items in one order (max ${MAX_TOTAL_UNITS})` }
    ),
  addressId: objectId.optional(), // defaults to the customer's default address
  whatsappNumber: z.string().trim().optional(), // must be one of the saved numbers
  note: z.string().trim().max(300).optional().default(""),
  // Cash on Delivery only — anything else (e.g. "upi") is rejected.
  paymentMethod: z.literal("cod").optional().default("cod"),
});
