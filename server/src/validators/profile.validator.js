import { z } from "zod";

const phone = z
  .string()
  .trim()
  .regex(/^\+?[1-9]\d{9,14}$/, "Invalid WhatsApp number (include country code)");

export const whatsappSchema = z.object({
  whatsappNumber: phone,
  altWhatsappNumber: phone.nullish(), // null removes the second number
});

export const addressSchema = z.object({
  label: z.enum(["Home", "Hostel", "Other"]).default("Home"),
  line1: z.string().trim().min(5, "Address too short").max(200),
  landmark: z.string().trim().max(100).optional().default(""),
});

export const addressUpdateSchema = addressSchema.partial();
