import { useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../cart";
import { useSettings } from "../settings";
import { api, ApiError, inr } from "../api";

declare global {
  interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: () => void) => void } }
}
interface Attempt { sig: string; code: string; keyId: string; razorpayOrderId: string; amount: number }
interface OrderResponse { code: string; online?: { keyId: string; razorpayOrderId: string; amount: number } }

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = "https://checkout.razorpay.com/v1/checkout.js";
    el.onload = () => resolve();
    el.onerror = () => reject(new Error("Could not load the payment window. Check your internet connection and try again."));
    document.body.appendChild(el);
  });
}

const PHONE = /^(\+91[\s-]?)?[6-9]\d{9}$/;

export default function Checkout() {
  const { lines, total, clear } = useCart();
  const { settings } = useSettings();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", phone: "", email: "", address: "", notes: "", fulfilment: "pickup", pay: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const set = (k: string) => (e: { target: { value: string } }) => setF(s => ({ ...s, [k]: e.target.value }));

  // UPI QR for the cart total (shown when the customer chooses UPI)
  const [qr, setQr] = useState("");
  const upiId = settings?.payment.upiId ?? "";
  const firstMethod = settings?.payment.online ? "online" : settings?.payment.cod ? "cod" : settings?.payment.upi ? "upi_manual" : "";
  const upiLink = (f.pay || firstMethod) === "upi_manual" && upiId && total > 0
    ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(settings?.businessName ?? "Karapodi")}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent((settings?.businessName ?? "Karapodi") + " order")}`
    : "";
  useEffect(() => {
    if (!upiLink) { setQr(""); return; }
    let live = true;
    QRCode.toDataURL(upiLink, { width: 240, margin: 2 }).then(u => { if (live) setQr(u); }).catch(() => { if (live) setQr(""); });
    return () => { live = false; };
  }, [upiLink]);

  if (lines.length === 0) return <div className="text-center py-16 px-4"><h1 className="title">Nothing to check out</h1><Link to="/food" className="btn">Browse the menu</Link></div>;
  if (!settings) return <p className="text-center py-16">Loading…</p>;

  const methods = [
    ...(settings.payment.online ? [{ id: "online", label: "Pay online now (UPI, GPay, cards). Your order is placed once payment succeeds" }] : []),
    ...(settings.payment.cod ? [{ id: "cod", label: f.fulfilment === "pickup" ? "Pay on pickup" : "Cash on delivery" }] : []),
    ...(settings.payment.upi ? [{ id: "upi_manual", label: "UPI (manual payment: you pay, then share the screenshot)" }] : []),
  ];
  const pay = f.pay || methods[0]?.id || "";
  const closed = !settings.ordering.open;

  const validate = () => {
    const e: Record<string, string> = {};
    if (f.name.trim().length < 2) e.name = "Enter your name.";
    if (!PHONE.test(f.phone.trim())) e.phone = "Enter a valid 10-digit mobile number.";
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email or leave it empty.";
    if (f.fulfilment === "delivery" && f.address.trim().length < 5) e.address = "Enter your delivery address.";
    if (!pay) e.pay = "No payment option is available. Please contact us.";
    return e;
  };

  const finish = (code: string) => {
    try { localStorage.setItem("karapodi-last-order", JSON.stringify({ code, phone: f.phone })); } catch { /* ignore */ }
    clear(); nav(`/order/${code}`);
  };

  const payOnline = async (a: Attempt) => {
    await loadRazorpay();
    const rzp = new window.Razorpay!({
      key: a.keyId, amount: a.amount, currency: "INR", order_id: a.razorpayOrderId,
      name: settings.businessName, description: `Order ${a.code}`,
      prefill: { name: f.name, contact: f.phone, email: f.email || undefined },
      theme: { color: "#0F5257" },
      handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        try { await api("/orders/verify", { method: "POST", body: JSON.stringify({ code: a.code, ...r }) }); finish(a.code); }
        catch { setBusy(false); setFormErr(`We received your payment but could not confirm it automatically. Please do not pay again. Contact us with order ID ${a.code}.`); }
      },
      modal: { ondismiss: () => { setBusy(false); setFormErr("Payment was not completed. Click the button to try again."); } },
    });
    rzp.on("payment.failed", () => setFormErr("The payment failed. You can try again."));
    rzp.open();
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault(); setFormErr("");
    const e = validate(); setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    let waitingForPayment = false;
    const sig = JSON.stringify([lines.map(l => [l.key, l.qty]), f.name, f.phone, f.email, f.address, f.notes, f.fulfilment]);
    try {
      if (pay === "online" && attempt && attempt.sig === sig) { waitingForPayment = true; await payOnline(attempt); return; }
      const r = await api<OrderResponse>("/orders", { method: "POST", body: JSON.stringify({
        customerName: f.name, phone: f.phone, email: f.email, notes: f.notes, fulfilment: f.fulfilment, paymentMethod: pay,
        address: f.fulfilment === "pickup" ? "Pickup" : f.address,
        items: lines.map(l => ({ productId: l.productId, variantId: l.variantId, quantity: l.qty })),
      }) });
      if (pay === "online" && r.online) {
        const a: Attempt = { sig, code: r.code, ...r.online };
        setAttempt(a); waitingForPayment = true; await payOnline(a); return;
      }
      finish(r.code);
    } catch (err) {
      waitingForPayment = false;
      const a = err as ApiError;
      setFormErr(a.message);
      if (a.fields) setErrs(Object.fromEntries(Object.entries(a.fields).map(([k, v]) => [k, v[0]])));
    } finally { if (!waitingForPayment) setBusy(false); }
  };

  const Err = ({ k }: { k: string }) => errs[k] ? <p className="err" role="alert">{errs[k]}</p> : null;

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <h1 className="title mb-6">Checkout</h1>
      {closed && <p className="mb-5 border-2 border-maroon bg-maroon/10 p-3">Ordering is closed right now{settings.ordering.next ? `. It opens ${settings.ordering.next}` : ""}. You can fill this in, but orders can only be placed when we're open.</p>}
      <div className="grid md:grid-cols-[1fr_20rem] gap-8">
        <form onSubmit={submit} noValidate className="space-y-4">
          <div><label className="label" htmlFor="name">Name</label><input id="name" className="field" value={f.name} onChange={set("name")} autoComplete="name" /><Err k="name" /></div>
          <div><label className="label" htmlFor="phone">Phone number</label><input id="phone" className="field" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" /><Err k="phone" /></div>
          <div><label className="label" htmlFor="email">Email (optional)</label><input id="email" className="field" type="email" value={f.email} onChange={set("email")} autoComplete="email" /><Err k="email" /></div>
          <fieldset><legend className="label">How would you like to get your order?</legend>
            {["pickup", "delivery"].map(v => <label key={v} className="mr-5"><input type="radio" name="ful" checked={f.fulfilment === v} onChange={() => setF(s => ({ ...s, fulfilment: v }))} /> {v === "pickup" ? "Pickup" : "Delivery"}</label>)}
          </fieldset>
          {f.fulfilment === "delivery" && <div><label className="label" htmlFor="address">Delivery address</label><textarea id="address" className="field" rows={3} value={f.address} onChange={set("address")} autoComplete="street-address" /><Err k="address" /></div>}
          {f.fulfilment === "pickup" && settings.contact.address && <p className="text-sm">Pickup from: {settings.contact.address}</p>}
          <div><label className="label" htmlFor="notes">Additional instructions (optional)</label><textarea id="notes" className="field" rows={2} value={f.notes} onChange={set("notes")} /></div>
          <fieldset><legend className="label">Payment</legend>
            {methods.length === 0 && <p className="err">No payment option is set up yet. Please contact us to order.</p>}
            {methods.map(m => <label key={m.id} className="block"><input type="radio" name="pay" checked={pay === m.id} onChange={() => setF(s => ({ ...s, pay: m.id }))} /> {m.label}</label>)}
            {pay === "online" && <p className="text-sm mt-1">You'll pay securely through Razorpay with GPay, PhonePe, any UPI app or a card. We only place your order after the payment succeeds.</p>}
            {pay === "upi_manual" && (
              <div className="mt-3 border-2 border-dashed border-maroon bg-ivory p-4 text-center">
                <p className="font-bold text-maroon">Pay {inr(total)} by UPI</p>
                <p className="text-sm mb-2">Scan with any UPI app, pay exactly this amount, then click Place order below.</p>
                {qr ? <img src={qr} alt={`UPI QR code to pay ${inr(total)}`} width={220} height={220} className="mx-auto border-2 border-ink bg-white" /> : <p className="text-sm">{upiId ? "Preparing QR code…" : "UPI ID not set up yet. Please contact us."}</p>}
                {upiId && <p className="mt-2 text-sm">UPI ID: <b>{upiId}</b></p>}
                {upiLink && <a href={upiLink} className="btn-sm inline-block mt-2 md:hidden">Pay with UPI app</a>}
                <p className="text-sm mt-2">After placing the order, send us the payment screenshot with your order ID. We confirm your order once we see the payment.</p>
              </div>
            )}
            <Err k="pay" />
          </fieldset>
          {formErr && <p className="err font-semibold" role="alert">{formErr}</p>}
          <button className="btn w-full" disabled={busy || closed || methods.length === 0}>{busy ? "Please wait…" : closed ? "Ordering is closed" : pay === "online" ? `Pay ${inr(total)} online` : `Place order · ${inr(total)}`}</button>
        </form>
        <aside className="bg-ivory border-2 border-ink p-4 h-fit">
          <h2 className="text-xl mb-2">Order summary</h2>
          <ul className="space-y-1 text-[15px]">{lines.map(l => <li key={l.key} className="flex justify-between gap-2"><span>{l.qty} × {l.name}{l.variantLabel ? ` (${l.variantLabel})` : ""}<br /><small>{inr(l.price)} each</small></span><b>{inr(l.price * l.qty)}</b></li>)}</ul>
          <div className="border-t-2 border-ink mt-3 pt-2 flex justify-between text-lg font-bold"><span>Total</span><span>{inr(total)}</span></div>
          <Link to="/cart" className="underline text-sm">Edit cart</Link>
        </aside>
      </div>
    </div>
  );
}