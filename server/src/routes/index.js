import { Router } from "express";
import customerAuthRoutes from "./customerAuth.routes.js";
import menuRoutes from "./menu.routes.js";
import profileRoutes from "./profile.routes.js";

const router = Router();

router.use("/auth/customer", customerAuthRoutes);
router.use("/menu", menuRoutes);
router.use("/profile", profileRoutes);

export default router;
