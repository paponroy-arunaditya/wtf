import { Router } from "express";
import { createOrder, listOrders, getOrder, cancelOrder, reorder } from "../controllers/order.controller.js";
import { requireCustomer } from "../middleware/requireCustomer.js";
import { validate } from "../middleware/validate.js";
import { createOrderSchema } from "../validators/order.validator.js";

const router = Router();
router.use(requireCustomer);

router.post("/", validate(createOrderSchema), createOrder);
router.get("/", listOrders);
router.get("/:id", getOrder);
router.patch("/:id/cancel", cancelOrder);
router.post("/:id/reorder", reorder);

export default router;
