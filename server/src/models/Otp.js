// src/models/Otp.js
import mongoose from "mongoose";

// Pending data is only applied after OTP proof, so an attacker cannot
// overwrite an unverified account's profile (or a WhatsApp change)
// before the real owner verifies.
const pendingProfileSchema = new mongoose.Schema(
  {
    firstName: String,
    lastName: String,
    whatsappNumber: String,
    ageVerified: Boolean,
  },
  { _id: false }
);
const pendingWhatsappSchema = new mongoose.Schema(
  { whatsappNumber: String, altWhatsappNumber: String },
  { _id: false }
);

const otpSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  purpose: {
    type: String,
    enum: ["signup", "login", "whatsapp_change"],
    required: true,
  },
  codeHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  pendingProfile: { type: pendingProfileSchema, default: undefined },
  pendingWhatsapp: { type: pendingWhatsappSchema, default: undefined },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

otpSchema.index({ email: 1, purpose: 1 }, { unique: true });
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // auto-delete

export default mongoose.model("Otp", otpSchema);
