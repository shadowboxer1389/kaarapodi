import { randomInt } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { orderingStatus, type Settings } from "../availability.js";

export const publicRouter = Router();

async function getSettings() {
  const { data, error } = await db.from("settings").select("*").eq("id", 1).single();
  if (error) throw error;
  return data as Settings;
}

publicRouter.get("/settings", async (_req, res, next) => {
  try {
    const s = await getSettings();
    res.json({
      businessName: s.business_name, tagline: s.tagline, announcement: s.announcement,
      contact: { phone: s.contact_phone, email: s.contact_email, address: s.contact_address,
        instagram: s.instagram, whatsapp: s.whatsapp },
      payment: { upi: s.upi_enabled, upiId: s.upi_enabled ? s.upi_id : "", cod: s.cod_enabled },
      ordering: orderingStatus(s),
    });
  } catch (e) { next(e); }
});

publicRouter.get("/categories", async (_req, res, next) => {
  try {
    const { data, error } = await db.from("categories").select("*").order("sort_order");
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
});

publicRouter.get("/products", async (req, res, next) => {
  try {
    let q = db.from("products").select("*, product_variants(*)").order("sort_order").order("name");
    if (req.query.type === "food" || req.query.type === "podi") q = q.eq("type", req.query.type);
    if (req.query.featured === "true") q = q.eq("is_featured", true);
    const { data, error } = await q;
    if (error) throw error;
    res.json(data);
  } catch (e) { next(e); }
});

const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email: z.string().trim().email().max(150).optional().or(z.literal("")),
  address: z.string().trim().min(5).max(500),
  notes: z.string().trim().max(500).optional(),
  fulfilment: z.enum(["pickup", "delivery"]),
  paymentMethod: z.enum(["upi_manual", "cod"]),
  items: z.array(z.object({
    productId: z.string().uuid(),
    variantId: z.string().uuid().optional(),
    quantity: z.number().int().min(1).max(50),
  })).min(1).max(50),
});

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => "ORD-" + Array.from({ length: 8 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");

publicRouter.post("/orders", async (req, res, next) => {
  try {
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: "Please check your details.", fields: parsed.error.flatten().fieldErrors });
    const o = parsed.data;

    const s = await getSettings();
    const status = orderingStatus(s);
    if (!status.open)
      return res.status(403).json({ error: status.reason, next: status.next });
    if (o.paymentMethod === "upi_manual" && !s.upi_enabled)
      return res.status(400).json({ error: "UPI payment is not available." });
    if (o.paymentMethod === "cod" && !s.cod_enabled)
      return res.status(400).json({ error: "Cash on delivery / pay on pickup is not available." });

    // Prices always come from the database, never from the browser.
    const ids = [...new Set(o.items.map(i => i.productId))];
    const { data: products, error } = await db.from("products").select("*, product_variants(*)").in("id", ids);
    if (error) throw error;

    let total = 0;
    const lines = [];
    for (const item of o.items) {
      const p = products?.find(x => x.id === item.productId);
      if (!p || !p.is_available)
        return res.status(409).json({ error: `${p?.name ?? "An item"} is no longer available. Please remove it from your cart.` });
      let price = Number(p.price_inr), label: string | null = null;
      if (item.variantId) {
        const v = p.product_variants.find((x: any) => x.id === item.variantId);
        if (!v || !v.is_available)
          return res.status(409).json({ error: `That pack size of ${p.name} is not available.` });
        price = Number(v.price_inr); label = v.label;
      } else if (p.product_variants.length > 0) {
        return res.status(400).json({ error: `Please choose a pack size for ${p.name}.` });
      }
      total += price * item.quantity;
      lines.push({ product_id: p.id, name: p.name, variant_label: label, unit_price_inr: price, quantity: item.quantity });
    }

    const code = makeCode();
    const { data: order, error: oErr } = await db.from("orders").insert({
      code, customer_name: o.customerName, phone: o.phone, email: o.email || null,
      address: o.address, notes: o.notes || null, fulfilment: o.fulfilment,
      payment_method: o.paymentMethod, total_inr: total,
    }).select().single();
    if (oErr) throw oErr;

    const { error: iErr } = await db.from("order_items").insert(lines.map(l => ({ ...l, order_id: order.id })));
    if (iErr) { await db.from("orders").delete().eq("id", order.id); throw iErr; }

    res.status(201).json({ code, total, items: lines, status: "pending" });
  } catch (e) { next(e); }
});

// Order confirmation lookup: the code is random and unguessable.
publicRouter.get("/orders/:code", async (req, res, next) => {
  try {
    const { data, error } = await db.from("orders").select("code,status,total_inr,fulfilment,payment_method,created_at,customer_name,order_items(name,variant_label,unit_price_inr,quantity)")
      .eq("code", req.params.code).maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Order not found." });
    res.json(data);
  } catch (e) { next(e); }
});
