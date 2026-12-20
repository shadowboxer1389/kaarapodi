import { Link, useParams } from "react-router-dom";
import { useFetch } from "../components/useFetch";
import { useSettings } from "../settings";
import { inr } from "../api";
import { whatsappLink } from "../components/Layout";
import type { OrderView } from "../types";

export default function Confirmation() {
  const { code } = useParams();
  const { data: o, error, loading } = useFetch<OrderView>(`/orders/${code}`);
  const { settings } = useSettings();
  if (loading) return <p className="text-center py-16">Loading your order…</p>;
  if (error || !o) return <div className="text-center py-16 px-4"><h1 className="title">Order not found</h1><p className="mb-4">{error}</p><Link to="/" className="btn">Back to home</Link></div>;

  const c = settings?.contact;
  const msg = `Hi, I have a question about my order ${o.code}.`;
  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      <div className="border-4 border-mustard bg-ivory p-6 text-center">
        <h1 className="text-maroon text-3xl md:text-4xl">We've received your order</h1>
        <p className="mt-2">Thank you, {o.customer_name}. Your order ID is</p>
        <p className="font-display text-3xl text-forest my-1" data-testid="order-code">{o.code}</p>
        <p className="text-sm">Please keep this ID. We'll confirm your order soon. Status: <b>{o.status}</b></p>
      </div>
      <ul className="mt-6 border-2 border-ink bg-ivory divide-y divide-ink/20">
        {o.order_items.map((i, n) => <li key={n} className="p-3 flex justify-between gap-3"><span>{i.quantity} × {i.name}{i.variant_label ? ` (${i.variant_label})` : ""}<br /><small>{inr(i.unit_price_inr)} each</small></span><b>{inr(i.unit_price_inr * i.quantity)}</b></li>)}
        <li className="p-3 flex justify-between text-xl font-bold"><span>Total</span><span>{inr(o.total_inr)}</span></li>
      </ul>
      <p className="mt-4">{o.fulfilment === "pickup" ? "Pickup" : "Delivery"} · {o.payment_method === "cod" ? (o.fulfilment === "pickup" ? "Pay on pickup" : "Cash on delivery") : "UPI (manual payment)"}</p>
      {o.payment_method === "upi_manual" && settings?.payment.upiId && (
        <p className="mt-3 border-2 border-dashed border-maroon p-3">Pay <b>{inr(o.total_inr)}</b> to UPI ID <b>{settings.payment.upiId}</b> and send us the payment screenshot with your order ID. We confirm the order after we see the payment.</p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        {c?.whatsapp && <a className="btn" href={whatsappLink(c.whatsapp, msg)}>Message us on WhatsApp</a>}
        {c?.phone && <a className="btn-sm" href={`tel:${c.phone}`}>Call {c.phone}</a>}
        {c?.email && <a className="btn-sm" href={`mailto:${c.email}?subject=${encodeURIComponent("Order " + o.code)}`}>Email us</a>}
        <Link to="/" className="btn-sm">Back to home</Link>
      </div>
    </div>
  );
}
