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
  label: z.enum(["Home", "Hostel", "Office", "Other"]).default("Home"),
  house: z.string().trim().max(100).optional().default(""),
  line1: z.string().trim().min(5, "Address too short").max(200),
  area: z.string().trim().max(100).optional().default(""),
  landmark: z.string().trim().max(100).optional().default(""),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN code must be 6 digits")
    .optional()
    .or(z.literal("")),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export const addressUpdateSchema = addressSchema.partial();

export const whatsappVerifySchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});
