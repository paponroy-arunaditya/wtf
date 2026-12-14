import mongoose from "mongoose";

const addressSchema = new mongoose.Schema({
  label: { type: String, enum: ["Home", "Hostel", "Other"], default: "Home" },
  line1: { type: String, required: true, trim: true },
  landmark: { type: String, trim: true, default: "" },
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
      validate: [(v) => v.length <= 2, "Maximum 2 addresses allowed"],
    },
    ageVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    googleId: { type: String, unique: true, sparse: true },
    authProvider: { type: String, enum: ["otp", "google"], default: "otp" },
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
    delete ret.id;
    return ret;
  },
});

export default mongoose.model("Customer", customerSchema);
