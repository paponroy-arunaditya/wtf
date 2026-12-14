import { Router } from "express";
import {
  updateWhatsapp, getAddresses, addAddress, updateAddress, deleteAddress, setDefaultAddress,
} from "../controllers/profile.controller.js";
import { requireCustomer } from "../middleware/requireCustomer.js";
import { validate } from "../middleware/validate.js";
import { whatsappSchema, addressSchema, addressUpdateSchema } from "../validators/profile.validator.js";

const router = Router();
router.use(requireCustomer);

router.patch("/whatsapp", validate(whatsappSchema), updateWhatsapp);
router.get("/addresses", getAddresses);
router.post("/addresses", validate(addressSchema), addAddress);
router.patch("/addresses/:id", validate(addressUpdateSchema), updateAddress);
router.patch("/addresses/:id/default", setDefaultAddress);
router.delete("/addresses/:id", deleteAddress);

export default router;
