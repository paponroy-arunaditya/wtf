import { Router } from "express";
import { requireOwner } from "../middleware/requireOwner.js";
import { validate } from "../middleware/validate.js";
import {
  getSettings, patchSettings, listOwnerOrders, getOwnerOrder,
  updateOrderStatus, markCashCollected, ownerSummary, listOwnerMenu,
  createMenuItem, updateMenuItem, setMenuAvailability, deleteMenuItem,
  listCustomOrders, createCustomOrder, updateCustomOrderStatus, listHistory,
} from "../controllers/owner.controller.js";
import {
  settingsSchema, orderStatusSchema, menuCreateSchema,
  menuUpdateSchema, availabilitySchema, customOrderCreateSchema, customOrderStatusSchema,
} from "../validators/owner.validator.js";

// All owner APIs: logged in via regular OTP + email == OWNER_EMAIL.
const router = Router();
router.use(requireOwner);

router.get("/summary", ownerSummary);
router.get("/settings", getSettings);
router.patch("/settings", validate(settingsSchema), patchSettings);

router.get("/orders", listOwnerOrders);
router.get("/orders/:id", getOwnerOrder);
router.patch("/orders/:id/status", validate(orderStatusSchema), updateOrderStatus);
router.patch("/orders/:id/cash-collected", markCashCollected);

router.get("/custom-orders", listCustomOrders);
router.get("/history", listHistory);
router.post("/custom-orders", validate(customOrderCreateSchema), createCustomOrder);
router.patch("/custom-orders/:id/status", validate(customOrderStatusSchema), updateCustomOrderStatus);

router.get("/menu", listOwnerMenu);
router.post("/menu", validate(menuCreateSchema), createMenuItem);
router.patch("/menu/:id", validate(menuUpdateSchema), updateMenuItem);
router.patch("/menu/:id/availability", validate(availabilitySchema), setMenuAvailability);
router.delete("/menu/:id", deleteMenuItem);

export default router;
