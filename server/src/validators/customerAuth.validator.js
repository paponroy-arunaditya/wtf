// src/validators/customerAuth.validator.js
import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Invalid email");
const whatsappNumber = z
  .string()
  .trim()
  .regex(/^\+?[1-9]\d{9,14}$/, "Invalid WhatsApp number (include country code)");
const ageVerified = z.literal(true, { message: "Age verification is required" });

export const signupSchema = z.object({
  email,
  firstName: z.string().trim().min(1, "First name required").max(50),
  lastName: z.string().trim().min(1, "Last name required").max(50),
  whatsappNumber,
  ageVerified,
});

export const loginSchema = z.object({ email });

export const verifyOtpSchema = z.object({
  email,
  otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
  purpose: z.enum(["signup", "login"]),
});

export const googleSchema = z.object({
  credential: z.string().min(10, "Google credential required"),
});

export const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(50).optional(),
  lastName: z.string().trim().min(1).max(50).optional(),
  whatsappNumber,
  ageVerified,
});