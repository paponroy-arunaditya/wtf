import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: objectId,
        variantId: objectId,
        qty: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Cart is empty")
    .max(30),
  addressId: objectId.optional(), // defaults to the customer's default address
  whatsappNumber: z.string().trim().optional(), // must be one of the saved numbers
  note: z.string().trim().max(300).optional().default(""),
  // Cash on Delivery only — anything else (e.g. "upi") is rejected.
  paymentMethod: z.literal("cod").optional().default("cod"),
});
