// src/controllers/customerAuth.controller.js
import { OAuth2Client } from "google-auth-library";
import Customer from "../models/Customer.js";
import { issueOtp, consumeOtp } from "../services/otp.service.js";
import {
  signCustomerToken,
  setCustomerCookie,
  clearCustomerCookie,
} from "../services/token.service.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const signup = asyncHandler(async (req, res) => {
  const { email, firstName, lastName, whatsappNumber, ageVerified } = req.body;

  const existing = await Customer.findOne({ email });
  if (existing?.emailVerified) {
    throw new ApiError(409, "Account already exists. Please log in");
  }

  await Customer.findOneAndUpdate(
    { email },
    { firstName, lastName, whatsappNumber, ageVerified },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  await issueOtp(email, "signup");
  res.json({ success: true, message: "OTP sent to your email" });
});

export const login = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const customer = await Customer.findOne({ email, emailVerified: true });
  if (customer) await issueOtp(email, "login");
  // Generic response: does not reveal whether the account exists
  res.json({ success: true, message: "If the account exists, an OTP has been sent" });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp, purpose } = req.body;

  await consumeOtp(email, purpose, otp);

  const customer = await Customer.findOne({ email });
  if (!customer) throw new ApiError(404, "Account not found");

  if (!customer.emailVerified) {
    customer.emailVerified = true;
    await customer.save();
  }

  setCustomerCookie(res, signCustomerToken(customer));
  res.json({ success: true, customer });
});

export const googleAuth = asyncHandler(async (req, res) => {
  const { credential } = req.body;

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, "Invalid Google credential");
  }

  if (!payload?.email || !payload.email_verified) {
    throw new ApiError(401, "Google email not verified");
  }

  const email = payload.email.toLowerCase();
  let customer = await Customer.findOne({ $or: [{ googleId: payload.sub }, { email }] });

  if (!customer) {
    customer = await Customer.create({
      email,
      firstName: payload.given_name || "Customer",
      lastName: payload.family_name || "",
      googleId: payload.sub,
      emailVerified: true,
      authProvider: "google",
    });
  } else if (!customer.googleId) {
    customer.googleId = payload.sub;
    customer.emailVerified = true;
    await customer.save();
  }

  setCustomerCookie(res, signCustomerToken(customer));
  // profileComplete=false → frontend must collect WhatsApp number + age confirmation
  res.json({ success: true, customer });
});

export const getMe = (req, res) => {
  res.json({ success: true, customer: req.customer });
};

export const updateMe = asyncHandler(async (req, res) => {
  Object.assign(req.customer, req.body);
  await req.customer.save();
  res.json({ success: true, customer: req.customer });
});

export const logout = (req, res) => {
  clearCustomerCookie(res);
  res.json({ success: true, message: "Logged out" });
};