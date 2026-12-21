import { Router } from "express";
import multer from "multer";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { db, BUCKET } from "../db.js";
import { checkPassword, requireAdmin, signToken } from "../auth.js";

export const adminRouter = Router();

adminRouter.post("/login", rateLimit({ windowMs: 15 * 60_000, limit: 10 }), (req, res) => {
  const pw = typeof req.body?.password === "string" ? req.body.password : "";
  if (!checkPassword(pw)) return res.status(401).json({ error: "Incorrect password." });
  res.json({ token: signToken() });
});

adminRouter.use(requireAdmin);

const product = z.object({
  type: z.enum(["food", "podi"]),
  category_id: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(1000).default(""),
  ingredients: z.string().max(1000).default(""),
  price_inr: z.number().min(0).max(100000),
  image_url: z.string().url().nullable().optional(),
  is_available: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  sort_order: z.number().int().default(0),
  variants: z.array(z.object({
    label: z.string().trim().min(1).max(40),
    price_inr: z.number().min(0).max(100000),
    is_available: z.boolean().default(true),
  })).default([]),
});

async function saveVariants(productId: string, variants: z.infer<typeof product>["variants"]) {
  await db.from("product_variants").delete().eq("product_id", productId);
  if (variants.length) {
    const { error } = await db.from("product_variants").insert(variants.map(v => ({ ...v, product_id: productId })));
    if (error) throw error;
  }
}

adminRouter.post("/products", async (req, res, next) => {
  try {
    const p = product.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: "Invalid product.", fields: p.error.flatten().fieldErrors });
    const { variants, ...row } = p.data;
    const { data, error } = await db.from("products").insert(row).select().single();
    if (error) throw error;
    await saveVariants(data.id, variants);
    res.status(201).json(data);
  } catch (e) { next(e); }
});

adminRouter.put("/products/:id", async (req, res, next) => {
  try {
    const p = product.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: "Invalid product.", fields: p.error.flatten().fieldErrors });
    const { variants, ...row } = p.data;
    const { data, error } = await db.from("products").update(row).eq("id", req.params.id).select().single();
    if (error) throw error;
    await saveVariants(req.params.id, variants);
    res.json(data);
  } catch (e) { next(e); }
});

// Quick toggle for "sold out"
adminRouter.patch("/products/:id/availability", async (req, res, next) => {
  try {
    const v = z.object({ is_available: z.boolean() }).safeParse(req.body);
    if (!v.success) return res.status(400).json({ error: "is_available must be true or false." });
    const { error } = await db.from("products").update(v.data).eq("id", req.params.id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (e) { next(e); }
});

adminRouter.delete("/products/:id", async (req, res, next) => {
  try {
    const { error } = await db.from("products").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (e) { next(e); }
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

adminRouter.post("/upload", upload.single("image"), async (req, res, next) => {
  try {
    const f = req.file;
    if (!f || !EXT[f.mimetype]) return res.status(400).json({ error: "Upload a JPG, PNG or WebP image under 5 MB." });
    const path = `${randomUUID()}.${EXT[f.mimetype]}`;
    const { error } = await db.storage.from(BUCKET).upload(path, f.buffer, { contentType: f.mimetype });
    if (error) throw error;
    res.json({ url: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl });
  } catch (e) { next(e); }
});

const category = z.object({ name: z.string().trim().min(1).max(60), type: z.enum(["food", "podi"]), sort_order: z.number().int().default(0) });

adminRouter.post("/categories", async (req, res, next) => {
  try {
    const c = category.safeParse(req.body);
    if (!c.success) return res.status(400).json({ error: "Invalid category." });
    const { data, error } = await db.from("categories").insert(c.data).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (e) { next(e); }
});
adminRouter.put("/categories/:id", async (req, res, next) => {
  try {
    const c = category.safeParse(req.body);
    if (!c.success) return res.status(400).json({ error: "Invalid category." });
    const { data, error } = await db.from("categories").update(c.data).eq("id", req.params.id).select().single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
});
adminRouter.delete("/categories/:id", async (req, res, next) => {
  try {
    const { error } = await db.from("categories").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (e) { next(e); }
});

adminRouter.get("/orders", async (req, res, next) => {
  try {
    let q = db.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(200);
    q = typeof req.query.status === "string" ? q.eq("status", req.query.status) : q.neq("status", "awaiting_payment");
    const { data, error } = await q;
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
});

adminRouter.patch("/orders/:id/status", async (req, res, next) => {
  try {
    const v = z.object({ status: z.enum(["pending", "confirmed", "preparing", "ready", "completed", "cancelled"]) }).safeParse(req.body);
    if (!v.success) return res.status(400).json({ error: "Invalid status." });
    const { error } = await db.from("orders").update(v.data).eq("id", req.params.id);
    if (error) throw error;
    res.json({ ok: true });
  } catch (e) { next(e); }
});

const settings = z.object({
  business_name: z.string().max(80), tagline: z.string().max(200), announcement: z.string().max(300),
  operating_days: z.array(z.number().int().min(0).max(6)).max(7),
  open_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/), close_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  timezone: z.string().max(60), ordering_enabled: z.boolean(),
  contact_phone: z.string().max(30), contact_email: z.string().max(150), contact_address: z.string().max(300),
  instagram: z.string().max(200), whatsapp: z.string().max(200),
  upi_enabled: z.boolean(), upi_id: z.string().max(100), cod_enabled: z.boolean(),
}).partial();

adminRouter.get("/settings", async (_req, res, next) => {
  try {
    const { data, error } = await db.from("settings").select("*").eq("id", 1).single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
});
adminRouter.put("/settings", async (req, res, next) => {
  try {
    const s = settings.safeParse(req.body);
    if (!s.success) return res.status(400).json({ error: "Invalid settings.", fields: s.error.flatten().fieldErrors });
    const { data, error } = await db.from("settings").update(s.data).eq("id", 1).select().single();
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
});
