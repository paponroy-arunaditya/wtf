import { Router } from "express";
import customerAuthRoutes from "./customerAuth.routes.js";
import menuRoutes from "./menu.routes.js";
import profileRoutes from "./profile.routes.js";
import orderRoutes from "./order.routes.js";
import configRoutes from "./config.routes.js";
import ownerRoutes from "./owner.routes.js";

const router = Router();

router.use("/auth/customer", customerAuthRoutes);
router.use("/menu", menuRoutes);
router.use("/profile", profileRoutes);
router.use("/orders", orderRoutes);
router.use("/config", configRoutes);
router.use("/owner", ownerRoutes);

export default router;
