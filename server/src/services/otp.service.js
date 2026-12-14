// src/services/otp.service.js
import crypto from "crypto";
import Otp from "../models/Otp.js";
import { sendOtpMail } from "./mail.service.js";
import { ApiError } from "../utils/ApiError.js";

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

const hash = (code) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(code).digest("hex");

export async function issueOtp(email, purpose) {
  const existing = await Otp.findOne({ email, purpose });
  if (existing && Date.now() - existing.createdAt.getTime() < RESEND_COOLDOWN_MS) {
    throw new ApiError(429, "Please wait a minute before requesting another OTP");
  }

  const code = String(crypto.randomInt(100000, 1000000));
  if (process.env.NODE_ENV !== "production") console.log(`[DEV OTP] ${email} ${purpose}: ${code}`);

  await Otp.findOneAndUpdate(
    { email, purpose },
    {
      codeHash: hash(code),
      attempts: 0,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
    },
    { upsert: true }
  );

  await sendOtpMail(email, code, purpose);
}

export async function consumeOtp(email, purpose, code) {
  const record = await Otp.findOne({ email, purpose });
  if (!record || record.expiresAt < new Date()) {
    throw new ApiError(400, "OTP expired or not requested");
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    await record.deleteOne();
    throw new ApiError(429, "Too many attempts. Request a new OTP");
  }

  record.attempts += 1;
  await record.save();

  const a = Buffer.from(record.codeHash);
  const b = Buffer.from(hash(code));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new ApiError(400, "Incorrect OTP");
  }

  await record.deleteOne();
}