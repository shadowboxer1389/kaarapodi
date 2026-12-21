import { createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import { db } from "./db.js";

export const razorpayConfigured = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function createRazorpayOrder(amountPaise: number, receipt: string): Promise<{ id: string; amount: number }> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const r = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt, notes: { order_code: receipt } }),
  });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error?.description ?? "Razorpay rejected the request");
  return { id: j.id, amount: j.amount };
}

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET ?? "").update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

// Marks the order as paid and placed. Safe to call twice (browser and webhook can both arrive).
export async function markPaid(razorpayOrderId: string, paymentId: string) {
  const { error } = await db.from("orders")
    .update({ payment_status: "paid", razorpay_payment_id: paymentId, status: "pending" })
    .eq("razorpay_order_id", razorpayOrderId).eq("status", "awaiting_payment");
  if (error) throw error;
}

// Backup path: Razorpay tells our server about the payment even if the customer closes the tab.
export async function webhookHandler(req: Request, res: Response) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const sig = req.headers["x-razorpay-signature"];
  if (!secret || typeof sig !== "string" || !Buffer.isBuffer(req.body)) return res.status(400).end();
  const expected = createHmac("sha256", secret).update(req.body).digest("hex");
  if (!safeEqual(expected, sig)) return res.status(400).end();
  try {
    const evt = JSON.parse(req.body.toString("utf8"));
    if (evt.event === "payment.captured" || evt.event === "order.paid") {
      const pay = evt.payload?.payment?.entity;
      if (pay?.order_id && pay?.id) await markPaid(pay.order_id, pay.id);
    }
    res.json({ ok: true });
  } catch (e) { console.error(e); res.status(500).end(); }
}