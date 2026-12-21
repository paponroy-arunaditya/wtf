// src/services/otp.service.js
import crypto from "crypto";
import Otp from "../models/Otp.js";
import { sendOtpMail } from "./mail.service.js";
import { ApiError } from "../utils/ApiError.js";
import { getJwtSecret } from "../config/env.js";

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

// Bind the hash to email + purpose so a code cannot be replayed across
// accounts or flows even if records are confused.
const hash = (email, purpose, code) =>
  crypto
    .createHmac("sha256", getJwtSecret())
    .update(`${email}|${purpose}|${code}`)
    .digest("hex");

/**
 * Issue an OTP. Returns { sent } — cooldown is reported, not thrown,
 * so auth endpoints can answer generically (no account enumeration).
 * With preservePending, an unexpired pending profile/WhatsApp change
 * is kept as-is: a second signup request cannot overwrite the first.
 */
export async function issueOtp(email, purpose, options = {}) {
  const existing = await Otp.findOne({ email, purpose });
  const unexpired = existing && existing.expiresAt > new Date();
  if (unexpired && Date.now() - existing.createdAt.getTime() < RESEND_COOLDOWN_MS) {
    if (options.throwOnCooldown) {
      throw new ApiError(429, "Please wait a minute before requesting another OTP");
    }
    return { sent: false, cooldown: true };
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const keepPending = options.preservePending && unexpired;
  const update = {
    codeHash: hash(email, purpose, code),
    attempts: 0,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    pendingProfile: keepPending
      ? existing.pendingProfile
      : options.pendingProfile,
    pendingWhatsapp: keepPending
      ? existing.pendingWhatsapp
      : options.pendingWhatsapp,
  };
  await Otp.findOneAndUpdate({ email, purpose }, update, { upsert: true });

  // Fire-and-forget mail so response timing does not reveal whether an
  // account exists; failures are logged, never leaked to the client.
  sendOtpMail(email, code, purpose).catch((err) =>
    console.error("OTP mail failed:", err.message)
  );
  return { sent: true };
}

export async function consumeOtp(email, purpose, code) {
  const record = await Otp.findOne({ email, purpose });
  if (!record || record.expiresAt < new Date()) {
    throw new ApiError(400, "OTP expired or not requested");
  }
  // Atomic attempt increment: parallel guesses cannot undercount.
  const bumped = await Otp.findOneAndUpdate(
    { _id: record._id, attempts: { $lt: MAX_ATTEMPTS } },
    { $inc: { attempts: 1 } },
    { new: true }
  );
  if (!bumped) {
    await Otp.deleteOne({ _id: record._id });
    throw new ApiError(429, "Too many attempts. Request a new OTP");
  }

  const a = Buffer.from(bumped.codeHash);
  const b = Buffer.from(hash(email, purpose, code));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new ApiError(400, "Incorrect OTP");
  }

  const result = {
    pendingProfile: bumped.pendingProfile?.toObject?.() ?? bumped.pendingProfile,
    pendingWhatsapp: bumped.pendingWhatsapp?.toObject?.() ?? bumped.pendingWhatsapp,
  };
  await Otp.deleteOne({ _id: record._id });
  return result;
}
