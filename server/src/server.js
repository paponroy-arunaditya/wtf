import "dotenv/config";
import { validateEnv } from "./config/env.js";
import app from "./app.js";
import { connectDB } from "./config/db.js";

validateEnv(); // fail fast on weak/missing secrets & config

const PORT = process.env.PORT || 5000;

await connectDB();
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
