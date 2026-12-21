import { useCallback, useEffect, useState } from "react";
import { adminApi } from "./adminApi";
import { inr } from "../api";

interface Order {
  id: string; code: string; customer_name: string; phone: string; email: string | null; address: string; notes: string | null;
  fulfilment: "pickup" | "delivery"; payment_method: string; status: string; total_inr: number; created_at: string; payment_status: string; razorpay_payment_id: string | null;
  order_items: { id: string; name: string; variant_label: string | null; unit_price_inr: number; quantity: number }[];
}
const STATUSES = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];
const label = (s: string, f: string) => s === "ready" ? (f === "pickup" ? "Ready for pickup" : "Out for delivery") : s[0].toUpperCase() + s.slice(1);
const color: Record<string, string> = { pending: "bg-mustard", confirmed: "bg-teal text-cream", preparing: "bg-teal text-cream", ready: "bg-forest text-cream", completed: "bg-forest text-cream", cancelled: "bg-maroon text-cream" };

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState(""); const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(true);
  const load = useCallback(() => adminApi<Order[]>("/orders" + (filter ? `?status=${filter}` : "")).then(d => { setOrders(d); setErr(""); }).catch(e => setErr(e.message)).finally(() => setLoading(false)), [filter]);
  useEffect(() => { load(); const t = setInterval(load, 30_000); return () => clearInterval(t); }, [load]);

  const setStatus = async (o: Order, status: string) => {
    try { await adminApi(`/orders/${o.id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); load(); } catch (e) { setErr((e as Error).message); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-maroon text-3xl">Orders</h1>
        <div className="flex gap-2">
          <select className="field !w-auto" value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>{STATUSES.map(s => <option key={s} value={s}>{label(s, "pickup")}</option>)}
          </select>
          <button className="btn-sm" onClick={load}>Refresh</button>
        </div>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {loading && <p>Loading orders…</p>}
      {!loading && orders.length === 0 && <p className="border-2 border-dashed border-ink p-8 text-center">No orders yet. New orders appear here automatically.</p>}
      <ul className="space-y-3">
        {orders.map(o => (
          <li key={o.id} className="bg-cream border-2 border-ink">
            <div className="p-3 flex flex-wrap items-center gap-3 justify-between">
              <button className="text-left flex-1 min-w-[12rem]" onClick={() => setOpen(open === o.id ? null : o.id)} aria-expanded={open === o.id}>
                <b>{o.code}</b> · {o.customer_name}<br /><small>{new Date(o.created_at).toLocaleString("en-IN")} · {o.fulfilment} · {o.payment_method === "cod" ? "Pay on pickup/delivery" : o.payment_method === "online" ? "Paid online (Razorpay)" : "UPI (manual)"}</small>
              </button>
              <b>{inr(o.total_inr)}</b>
              <span className={`px-2 border-2 border-ink text-sm font-bold ${color[o.status]}`}>{label(o.status, o.fulfilment)}</span>
              <select className="field !w-auto" value={o.status} onChange={e => setStatus(o, e.target.value)} aria-label={`Status for ${o.code}`}>
                {STATUSES.map(s => <option key={s} value={s}>{label(s, o.fulfilment)}</option>)}
              </select>
            </div>
            {open === o.id && (
              <div className="border-t-2 border-ink p-3 bg-ivory grid sm:grid-cols-2 gap-4 text-[15px]">
                <div>
                  <p><b>Phone:</b> <a className="underline" href={`tel:${o.phone}`}>{o.phone}</a></p>
                  {o.email && <p><b>Email:</b> {o.email}</p>}
                  <p><b>{o.fulfilment === "pickup" ? "Pickup" : "Address"}:</b> {o.fulfilment === "pickup" ? "Customer will collect" : o.address}</p>
                  {o.razorpay_payment_id && <p><b>Razorpay payment ID:</b> 
                  {o.razorpay_payment_id}</p>}
                </div>
                <ul>{o.order_items.map(i => <li key={i.id} className="flex justify-between gap-2"><span>{i.quantity} × {i.name}{i.variant_label ? ` (${i.variant_label})` : ""}</span><span>{inr(i.unit_price_inr * i.quantity)}</span></li>)}</ul>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
