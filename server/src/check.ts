import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
console.log("SUPABASE_URL:", url ? url : "MISSING");
console.log("SERVICE ROLE KEY:", key ? `${key.slice(0, 6)}... (${key.length} characters)` : "MISSING");
if (!url || !key) {
  console.log("\nPROBLEM: the .env file is missing or incomplete. It must be inside the server folder.");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
for (const t of ["settings", "categories", "products", "product_variants", "orders", "order_items"]) {
  const { error } = await db.from(t).select("*", { head: true, count: "exact" });
  console.log(t.padEnd(18), error ? "FAILED: " + error.message : "ok");
}
const { data, error } = await db.storage.listBuckets();
console.log("image bucket".padEnd(18), error ? "FAILED: " + error.message : data.some(b => b.name === "product-images") ? "ok" : "MISSING (run the last lines of schema.sql)");