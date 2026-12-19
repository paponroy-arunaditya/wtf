import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import MenuItem from "../models/MenuItem.js";
import { menuData } from "../data/menu.data.js";

const slugify = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

await connectDB();

const ops = menuData.map((item, i) => ({
  updateOne: {
    filter: { slug: slugify(item.name) },
    update: {
      $set: {
        name: item.name,
        category: item.category,
        description: item.description,
        isVeg: item.isVeg,
        isBestseller: item.isBestseller,
        variants: item.variants,
        sortOrder: i,
      },
      $setOnInsert: { isAvailable: true },
    },
    upsert: true,
  },
}));

const result = await MenuItem.bulkWrite(ops);
console.log(`Seeded: ${result.upsertedCount} new, ${result.modifiedCount} updated`);
await mongoose.disconnect();
