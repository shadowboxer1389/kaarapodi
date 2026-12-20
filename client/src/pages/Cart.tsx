import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../cart";
import { useSettings } from "../settings";
import { inr } from "../api";

export default function Cart() {
  const { lines, total, setQty, remove } = useCart();
  const { settings } = useSettings();
  const nav = useNavigate();
  const closed = settings && !settings.ordering.open;

  if (lines.length === 0) return (
    <div className="max-w-xl mx-auto text-center py-16 px-4">
      <h1 className="title">Your cart is empty</h1>
      <p className="mb-6">Add something from the menu to get started.</p>
      <div className="flex gap-3 justify-center flex-wrap"><Link to="/food" className="btn">Browse food</Link><Link to="/podi" className="btn">Browse podi</Link></div>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <h1 className="title mb-6">Your cart</h1>
      <ul className="border-2 border-ink bg-ivory divide-y-2 divide-ink/20">
        {lines.map(l => (
          <li key={l.key} className="p-4 flex flex-wrap items-center gap-3 justify-between">
            <div className="min-w-[10rem] flex-1"><b>{l.name}</b>{l.variantLabel && <span> · {l.variantLabel}</span>}<div className="text-sm">{inr(l.price)} each</div></div>
            <div className="flex border-2 border-ink">
              <button className="px-3 font-bold" aria-label={`Decrease ${l.name}`} onClick={() => setQty(l.key, l.qty - 1)}>−</button>
              <span className="px-3 grid place-items-center">{l.qty}</span>
              <button className="px-3 font-bold" aria-label={`Increase ${l.name}`} onClick={() => setQty(l.key, l.qty + 1)}>+</button>
            </div>
            <div className="w-24 text-right font-bold">{inr(l.price * l.qty)}</div>
            <button className="text-maroon underline" onClick={() => remove(l.key)}>Remove</button>
          </li>
        ))}
      </ul>
      <div className="mt-5 text-right space-y-1">
        <div>Subtotal: {inr(total)}</div>
        <div className="text-2xl font-bold">Total: {inr(total)}</div>
      </div>
      {closed && <p className="mt-4 border-2 border-maroon bg-maroon/10 p-3">Ordering is closed right now{settings.ordering.next ? `. It opens ${settings.ordering.next}` : ""}. Your cart is saved, so you can come back and check out when it opens.</p>}
      <div className="mt-6 flex flex-wrap gap-3 justify-between">
        <Link to="/food" className="btn-sm">Continue shopping</Link>
        <button className="btn" onClick={() => nav("/checkout")}>Proceed to checkout</button>
      </div>
    </div>
  );
}
