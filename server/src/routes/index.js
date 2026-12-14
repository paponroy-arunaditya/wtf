import { Router } from "express";
import customerAuthRoutes from "./customerAuth.routes.js";
import menuRoutes from "./menu.routes.js";
import profileRoutes from "./profile.routes.js";
import orderRoutes from "./order.routes.js";

const router = Router();

router.use("/auth/customer", customerAuthRoutes);
router.use("/menu", menuRoutes);
router.use("/profile", profileRoutes);
router.use("/orders", orderRoutes);

export default router;
