import { Router } from "express";
import { shopConfig } from "../utils/pricing.js";
import { getShopSettings } from "../services/shopSettings.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

// Public shop config so the client can preview delivery distance/fee
// (and know payment is COD-only) before ordering. Reads the owner-set
// ShopSettings (pin, hours, open/closed); server still recalculates
// everything on order creation.
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const settings = await getShopSettings();
    res.json({ success: true, ...shopConfig(settings) });
  })
);

export default router;
