import { useEffect, useState } from "react";
import { useCart } from "../cart";
import { inr } from "../api";
import type { Product } from "../types";

export default function ProductCard({ p }: { p: Product }) {
  const { add } = useCart();
  const variants = p.product_variants;
  const firstOk = variants.find(v => v.is_available);
  const [vid, setVid] = useState(firstOk?.id ?? "");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(false), 1500); return () => clearTimeout(t); }, [added]);

  const variant = variants.find(v => v.id === vid);
  const price = Number(variant ? variant.price_inr : p.price_inr);
  const soldOut = !p.is_available || (variants.length > 0 && !firstOk);

  const addToCart = () => {
    add({ productId: p.id, variantId: variant?.id, name: p.name, variantLabel: variant?.label, price }, qty);
    setAdded(true); setQty(1);
  };

  return (
    <article className={`bg-ivory border-2 border-ink flex flex-col ${soldOut ? "opacity-80" : ""}`}>
      <div className="aspect-[4/3] bg-teal border-b-2 border-ink relative grid place-items-center text-cream/80">
        {p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" className="w-full h-full object-cover" /> : <span className="dots absolute inset-0" />}
        <span className={`absolute top-2 -left-1 font-bold text-sm px-3 border-2 border-ink ${soldOut ? "bg-maroon text-cream" : "bg-mustard"}`}>
          {soldOut ? "Sold out" : "Available"}
        </span>
      </div>
      <div className="p-4 flex flex-col gap-1 flex-1">
        <h3 className="text-xl">{p.name}</h3>
        {p.description && <p className="text-[15px] opacity-85">{p.description}</p>}
        {p.ingredients && <p className="text-sm opacity-75"><b>Ingredients:</b> {p.ingredients}</p>}
        <div className="flex-1" />
        {variants.length > 0 && (
          <label className="text-sm font-semibold mt-2">Pack size
            <select className="field mt-1" value={vid} onChange={e => setVid(e.target.value)} disabled={soldOut}>
              {variants.map(v => <option key={v.id} value={v.id} disabled={!v.is_available}>{v.label} · {inr(v.price_inr)}{v.is_available ? "" : " (sold out)"}</option>)}
            </select>
          </label>
        )}
        <div className="text-xl font-bold text-maroon mt-1">{inr(price)}</div>
        <div className="flex gap-2 mt-2 items-stretch">
          <div className="flex border-2 border-ink">
            <button type="button" className="px-3 font-bold" aria-label="Decrease quantity" onClick={() => setQty(q => Math.max(1, q - 1))} disabled={soldOut}>−</button>
            <span className="px-2 grid place-items-center min-w-8" aria-live="polite">{qty}</span>
            <button type="button" className="px-3 font-bold" aria-label="Increase quantity" onClick={() => setQty(q => Math.min(50, q + 1))} disabled={soldOut}>+</button>
          </div>
          <button type="button" className="btn-sm flex-1" disabled={soldOut} onClick={addToCart}>{added ? "Added ✓" : "Add to cart"}</button>
        </div>
      </div>
    </article>
  );
}
