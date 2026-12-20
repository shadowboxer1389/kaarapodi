import { useEffect, useState } from "react";
import { adminApi } from "./adminApi";
import { api } from "../api";
import type { Category } from "../types";

export default function Categories() {
  const [cats, setCats] = useState<Category[]>([]); const [err, setErr] = useState("");
  const [name, setName] = useState(""); const [type, setType] = useState<"food" | "podi">("food");
  const load = () => api<Category[]>("/categories").then(setCats).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const run = async (fn: () => Promise<unknown>) => { setErr(""); try { await fn(); await load(); } catch (e) { setErr((e as Error).message); } };

  return (
    <div>
      <h1 className="text-maroon text-3xl mb-4">Categories</h1>
      {err && <p className="err" role="alert">{err}</p>}
      <form className="flex flex-wrap gap-2 mb-6" onSubmit={e => { e.preventDefault(); run(async () => { await adminApi("/categories", { method: "POST", body: JSON.stringify({ name, type, sort_order: cats.length }) }); setName(""); }); }}>
        <input className="field !w-auto flex-1 min-w-[10rem]" placeholder="New category name" value={name} onChange={e => setName(e.target.value)} aria-label="Category name" />
        <select className="field !w-auto" value={type} onChange={e => setType(e.target.value as "food" | "podi")} aria-label="Menu"><option value="food">Food</option><option value="podi">Podi</option></select>
        <button className="btn-sm" disabled={!name.trim()}>Add category</button>
      </form>
      {cats.length === 0 && <p className="border-2 border-dashed border-ink p-6 text-center">No categories yet. Categories are optional and let customers filter the menu.</p>}
      {(["food", "podi"] as const).map(t => (
        <div key={t} className="mb-6">
          {cats.some(c => c.type === t) && <h2 className="text-xl mb-2">{t === "food" ? "Food" : "Podi"}</h2>}
          <ul className="space-y-2">{cats.filter(c => c.type === t).map(c => (
            <li key={c.id} className="flex gap-2 items-center bg-cream border-2 border-ink p-2">
              <input className="field flex-1" defaultValue={c.name} aria-label={`Rename ${c.name}`}
                onBlur={e => { const v = e.target.value.trim(); if (v && v !== c.name) run(() => adminApi(`/categories/${c.id}`, { method: "PUT", body: JSON.stringify({ name: v, type: c.type, sort_order: c.sort_order }) })); }} />
              <button className="text-maroon underline" onClick={() => { if (window.confirm(`Delete "${c.name}"? Its products stay, but become uncategorised.`)) run(() => adminApi(`/categories/${c.id}`, { method: "DELETE" })); }}>Delete</button>
            </li>))}</ul>
        </div>
      ))}
    </div>
  );
}
