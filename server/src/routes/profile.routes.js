import { Router } from "express";
import {
  updateWhatsapp, verifyWhatsapp, getAddresses, addAddress, updateAddress, deleteAddress, setDefaultAddress,
} from "../controllers/profile.controller.js";
import { requireCustomer } from "../middleware/requireCustomer.js";
import { validate } from "../middleware/validate.js";
import { emailLimiter } from "../middleware/rateLimit.js";
import { whatsappSchema, whatsappVerifySchema, addressSchema, addressUpdateSchema } from "../validators/profile.validator.js";

const router = Router();
router.use(requireCustomer);

router.patch("/whatsapp", emailLimiter, validate(whatsappSchema), updateWhatsapp);
router.post("/whatsapp/verify", emailLimiter, validate(whatsappVerifySchema), verifyWhatsapp);
router.get("/addresses", getAddresses);
router.post("/addresses", validate(addressSchema), addAddress);
router.patch("/addresses/:id", validate(addressUpdateSchema), updateAddress);
router.patch("/addresses/:id/default", setDefaultAddress);
router.delete("/addresses/:id", deleteAddress);

export default router;
