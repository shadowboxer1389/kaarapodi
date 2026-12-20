import { useEffect, useState, type FormEvent } from "react";
import { adminApi } from "./adminApi";
import { api, ApiError, inr } from "../api";
import type { Category, Product } from "../types";

interface Form {
  id?: string; type: "food" | "podi"; category_id: string; name: string; description: string; ingredients: string; price_inr: string;
  image_url: string; is_available: boolean; is_featured: boolean; variants: { label: string; price_inr: string; is_available: boolean }[];
}
const blank = (type: "food" | "podi"): Form => ({ type, category_id: "", name: "", description: "", ingredients: "", price_inr: "", image_url: "", is_available: true, is_featured: false, variants: [] });
const fromProduct = (p: Product): Form => ({ id: p.id, type: p.type, category_id: p.category_id ?? "", name: p.name, description: p.description, ingredients: p.ingredients, price_inr: String(p.price_inr),
  image_url: p.image_url ?? "", is_available: p.is_available, is_featured: p.is_featured, variants: p.product_variants.map(v => ({ label: v.label, price_inr: String(v.price_inr), is_available: v.is_available })) });

function ProductForm({ init, cats, onDone, onCancel }: { init: Form; cats: Category[]; onDone: () => void; onCancel: () => void }) {
  const [f, setF] = useState(init); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [up, setUp] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(s => ({ ...s, [k]: v }));

  const upload = async (file: File) => {
    setUp(true); setErr("");
    try { const fd = new FormData(); fd.append("image", file); const r = await adminApi<{ url: string }>("/upload", { method: "POST", body: fd }); set("image_url", r.url); }
    catch (e) { setErr((e as Error).message); } finally { setUp(false); }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setErr("");
    const price = Number(f.price_inr);
    if (!f.name.trim()) return setErr("Enter a name.");
    if (f.price_inr === "" || isNaN(price) || price < 0) return setErr("Enter a valid price in ₹.");
    for (const v of f.variants) if (!v.label.trim() || v.price_inr === "" || isNaN(Number(v.price_inr))) return setErr("Each pack size needs a label and a price.");
    setBusy(true);
    const body = { type: f.type, category_id: f.category_id || null, name: f.name, description: f.description, ingredients: f.ingredients, price_inr: price,
      image_url: f.image_url || null, is_available: f.is_available, is_featured: f.is_featured, variants: f.variants.map(v => ({ ...v, price_inr: Number(v.price_inr) })) };
    try { await adminApi(f.id ? `/products/${f.id}` : "/products", { method: f.id ? "PUT" : "POST", body: JSON.stringify(body) }); onDone(); }
    catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="border-4 border-mustard bg-cream p-4 space-y-3 mb-6">
      <h2 className="text-xl">{f.id ? "Edit product" : "Add product"}</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="label" htmlFor="pt">Menu</label>
          <select id="pt" className="field" value={f.type} onChange={e => setF(s => ({ ...s, type: e.target.value as "food" | "podi", category_id: "" }))}><option value="food">Food</option><option value="podi">Podi</option></select></div>
        <div><label className="label" htmlFor="pc">Category</label>
          <select id="pc" className="field" value={f.category_id} onChange={e => set("category_id", e.target.value)}><option value="">None</option>{cats.filter(c => c.type === f.type).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="pn">Name</label><input id="pn" className="field" value={f.name} onChange={e => set("name", e.target.value)} /></div>
        <div><label className="label" htmlFor="pp">{f.variants.length ? "Base price (₹, used if no pack size)" : "Price (₹)"}</label><input id="pp" className="field" inputMode="decimal" value={f.price_inr} onChange={e => set("price_inr", e.target.value)} /></div>
      </div>
      <div><label className="label" htmlFor="pd">Description</label><textarea id="pd" className="field" rows={2} value={f.description} onChange={e => set("description", e.target.value)} /></div>
      {f.type === "podi" && <div><label className="label" htmlFor="pi">Ingredients</label><textarea id="pi" className="field" rows={2} value={f.ingredients} onChange={e => set("ingredients", e.target.value)} /></div>}
      <div><label className="label" htmlFor="img">Image (JPG, PNG or WebP, max 5 MB)</label>
        <input id="img" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => e.target.files?.[0] && upload(e.target.files[0])} />
        {up && <span className="ml-2">Uploading…</span>}
        {f.image_url && <div className="mt-2 flex items-center gap-3"><img src={f.image_url} alt="" className="h-20 w-28 object-cover border-2 border-ink" /><button type="button" className="text-maroon underline" onClick={() => set("image_url", "")}>Remove image</button></div>}</div>
      <fieldset><legend className="label">Pack sizes (optional, e.g. 100g / 250g)</legend>
        {f.variants.map((v, i) => (
          <div key={i} className="flex flex-wrap gap-2 mb-2 items-center">
            <input className="field !w-32" placeholder="Label" aria-label="Pack size label" value={v.label} onChange={e => set("variants", f.variants.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
            <input className="field !w-28" placeholder="Price ₹" aria-label="Pack size price" inputMode="decimal" value={v.price_inr} onChange={e => set("variants", f.variants.map((x, j) => j === i ? { ...x, price_inr: e.target.value } : x))} />
            <label><input type="checkbox" checked={v.is_available} onChange={e => set("variants", f.variants.map((x, j) => j === i ? { ...x, is_available: e.target.checked } : x))} /> Available</label>
            <button type="button" className="text-maroon underline" onClick={() => set("variants", f.variants.filter((_, j) => j !== i))}>Remove</button>
          </div>))}
        <button type="button" className="btn-sm" onClick={() => set("variants", [...f.variants, { label: "", price_inr: "", is_available: true }])}>Add pack size</button>
      </fieldset>
      <div className="flex flex-wrap gap-5">
        <label><input type="checkbox" checked={f.is_available} onChange={e => set("is_available", e.target.checked)} /> Available (untick = sold out)</label>
        <label><input type="checkbox" checked={f.is_featured} onChange={e => set("is_featured", e.target.checked)} /> Show on homepage</label>
      </div>
      {err && <p className="err font-semibold" role="alert">{err}</p>}
      <div className="flex gap-3"><button className="btn" disabled={busy || up}>{busy ? "Saving…" : "Save product"}</button><button type="button" className="btn-sm" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export default function Products() {
  const [items, setItems] = useState<Product[]>([]); const [cats, setCats] = useState<Category[]>([]);
  const [type, setType] = useState<"food" | "podi">("food"); const [editing, setEditing] = useState<Form | null>(null);
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(true);
  const load = () => Promise.all([api<Product[]>("/products"), api<Category[]>("/categories")]).then(([p, c]) => { setItems(p); setCats(c); setErr(""); }).catch(e => setErr(e.message)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);
  const run = async (fn: () => Promise<unknown>) => { setErr(""); try { await fn(); await load(); } catch (e) { setErr((e as Error).message); } };
  const shown = items.filter(p => p.type === type);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-maroon text-3xl">Products</h1>
        <button className="btn-sm" onClick={() => setEditing(blank(type))}>Add {type === "food" ? "food item" : "podi"}</button>
      </div>
      <div className="flex gap-2 mb-4" role="group" aria-label="Menu">
        {(["food", "podi"] as const).map(t => <button key={t} aria-pressed={type === t} onClick={() => setType(t)} className={`px-4 py-1 border-2 border-ink font-semibold ${type === t ? "bg-maroon text-cream" : "bg-cream"}`}>{t === "food" ? "Food" : "Podi"} ({items.filter(p => p.type === t).length})</button>)}
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {editing && <ProductForm init={editing} cats={cats} onCancel={() => setEditing(null)} onDone={() => { setEditing(null); load(); }} />}
      {loading && <p>Loading…</p>}
      {!loading && shown.length === 0 && <p className="border-2 border-dashed border-ink p-8 text-center">No {type} items yet. Use "Add" to create your first one.</p>}
      <ul className="space-y-2">
        {shown.map(p => (
          <li key={p.id} className="bg-cream border-2 border-ink p-3 flex flex-wrap items-center gap-3">
            {p.image_url ? <img src={p.image_url} alt="" className="h-14 w-20 object-cover border-2 border-ink" /> : <div className="h-14 w-20 bg-teal border-2 border-ink" />}
            <div className="flex-1 min-w-[10rem]"><b>{p.name}</b>{p.is_featured && <span className="ml-2 text-xs bg-mustard border border-ink px-1">Homepage</span>}<br />
              <small>{p.product_variants.length ? p.product_variants.map(v => `${v.label} ${inr(v.price_inr)}`).join(" · ") : inr(p.price_inr)}</small></div>
            <label className="text-sm"><input type="checkbox" checked={p.is_available} onChange={e => run(() => adminApi(`/products/${p.id}/availability`, { method: "PATCH", body: JSON.stringify({ is_available: e.target.checked }) }))} /> {p.is_available ? "Available" : "Sold out"}</label>
            <button className="btn-sm" onClick={() => { setEditing(fromProduct(p)); window.scrollTo(0, 0); }}>Edit</button>
            <button className="text-maroon underline" onClick={() => { if (window.confirm(`Delete "${p.name}"? This can't be undone.`)) run(() => adminApi(`/products/${p.id}`, { method: "DELETE" })); }}>Delete</button>
          </li>))}
      </ul>
    </div>
  );
}
