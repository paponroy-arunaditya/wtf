import mongoose from "mongoose";

export const MAX_ADDRESSES = 5;

const addressSchema = new mongoose.Schema({
  label: { type: String, enum: ["Home", "Hostel", "Office", "Other"], default: "Home" },
  house: { type: String, trim: true, default: "" }, // flat / house no.
  line1: { type: String, required: true, trim: true },
  area: { type: String, trim: true, default: "" },
  landmark: { type: String, trim: true, default: "" },
  pincode: { type: String, trim: true, default: "" },
  lat: { type: Number, min: -90, max: 90 },
  lng: { type: Number, min: -180, max: 180 },
  isDefault: { type: Boolean, default: false },
});

const customerSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, trim: true, default: "" },
    whatsappNumber: { type: String, trim: true },
    altWhatsappNumber: { type: String, trim: true },
    addresses: {
      type: [addressSchema],
      default: [],
      validate: [(v) => v.length <= MAX_ADDRESSES, `Maximum ${MAX_ADDRESSES} addresses allowed`],
    },
    ageVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    googleId: { type: String, unique: true, sparse: true },
    authProvider: { type: String, enum: ["otp", "google"], default: "otp" },
    // Bumped on logout to revoke all previously issued JWTs.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

customerSchema.virtual("profileComplete").get(function () {
  return Boolean(this.whatsappNumber && this.ageVerified);
});

customerSchema.set("toJSON", {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.__v;
    delete ret.tokenVersion;
    delete ret.id;
    return ret;
  },
});

export default mongoose.model("Customer", customerSchema);
