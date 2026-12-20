import { useState } from "react";
import { useFetch } from "../components/useFetch";
import ProductCard from "../components/ProductCard";
import type { Category, Product } from "../types";

export default function Menu({ type }: { type: "food" | "podi" }) {
  const products = useFetch<Product[]>(`/products?type=${type}`);
  const cats = useFetch<Category[]>("/categories");
  const [cat, setCat] = useState("all");
  const isFood = type === "food";
  const list = (cats.data ?? []).filter(c => c.type === type && products.data?.some(p => p.category_id === c.id));
  const shown = (products.data ?? []).filter(p => cat === "all" || p.category_id === cat);

  return (
    <div className={`py-10 px-4 ${isFood ? "" : "bg-ivory"}`}>
      <div className="max-w-5xl mx-auto">
        <h1 className="title">{isFood ? "Our Food" : "Our Podi"}</h1>
        <p className="text-center mb-6 opacity-85">{isFood ? "Prepared fresh for the weekend. Prices in ₹." : "Traditional spice powders, packed by weight. Choose your pack size."}</p>

        {list.length > 0 && (
          <div className="flex flex-wrap gap-2 justify-center mb-7" role="group" aria-label="Categories">
            {[{ id: "all", name: "All" }, ...list].map(c => (
              <button key={c.id} type="button" onClick={() => setCat(c.id)} aria-pressed={cat === c.id}
                className={`px-4 py-1 border-2 border-ink font-semibold ${cat === c.id ? "bg-maroon text-cream" : "bg-ivory"}`}>{c.name}</button>
            ))}
          </div>
        )}

        {products.loading && <p className="text-center">Loading the menu…</p>}
        {products.error && (
          <div className="text-center"><p className="text-maroon font-semibold mb-3">{products.error}</p><button className="btn-sm" onClick={products.retry}>Try again</button></div>
        )}
        {!products.loading && !products.error && shown.length === 0 && (
          <div className="text-center border-2 border-dashed border-ink p-10">
            <p className="font-display text-2xl text-maroon">The menu is coming soon</p>
            <p>New items will show up here as soon as they are added.</p>
          </div>
        )}
        <div className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">{shown.map(p => <ProductCard key={p.id} p={p} />)}</div>
      </div>
    </div>
  );
}
