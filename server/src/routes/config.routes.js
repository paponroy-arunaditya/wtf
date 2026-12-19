import { Router } from "express";
import { shopConfig } from "../utils/pricing.js";

const router = Router();

// Public shop config so the client can preview delivery distance/fee
// (and know payment is COD-only) before ordering. Server still
// recalculates everything on order creation.
router.get("/", (req, res) => {
  res.json({ success: true, ...shopConfig() });
});

export default router;
