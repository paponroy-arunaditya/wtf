// src/routes/customerAuth.routes.js
import { Router } from "express";
import {
  signup, login, verifyOtp, googleAuth, getMe, updateMe, logout,
} from "../controllers/customerAuth.controller.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { requireCustomer } from "../middleware/requireCustomer.js";
import {
  signupSchema, loginSchema, verifyOtpSchema, googleSchema, profileSchema,
} from "../validators/customerAuth.validator.js";

const router = Router();

router.post("/signup", authLimiter, validate(signupSchema), signup);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/verify-otp", authLimiter, validate(verifyOtpSchema), verifyOtp);
router.post("/google", authLimiter, validate(googleSchema), googleAuth);
router.post("/logout", logout);
router.get("/me", requireCustomer, getMe);
router.patch("/me", requireCustomer, validate(profileSchema), updateMe);

export default router;