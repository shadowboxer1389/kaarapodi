import { useEffect, useState, type FormEvent } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { adminApi, getToken, setToken } from "./adminApi";

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { const r = await adminApi<{ token: string }>("/login", { method: "POST", body: JSON.stringify({ password: pw }) }); setToken(r.token); onDone(); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen grid place-items-center bg-teal dots px-4">
      <form onSubmit={submit} className="bg-ivory border-4 border-mustard p-8 w-full max-w-sm space-y-4">
        <h1 className="text-maroon text-3xl text-center">Admin login</h1>
        <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" className="field" value={pw} onChange={e => setPw(e.target.value)} autoFocus autoComplete="current-password" /></div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn w-full" disabled={busy || !pw}>{busy ? "Checking…" : "Log in"}</button>
      </form>
    </div>
  );
}

export default function AdminLayout() {
  const [authed, setAuthed] = useState(!!getToken());
  useEffect(() => { const f = () => setAuthed(false); window.addEventListener("admin-logout", f); return () => window.removeEventListener("admin-logout", f); }, []);
  if (!authed) return <Login onDone={() => setAuthed(true)} />;
  const cls = ({ isActive }: { isActive: boolean }) => `px-3 py-1 rounded ${isActive ? "bg-cream/25" : "hover:bg-cream/15"}`;
  return (
    <div className="min-h-screen bg-ivory">
      <header className="bg-forest text-cream font-semibold">
        <div className="max-w-5xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="font-display text-xl text-mustard">Karapodi admin</span>
          <nav className="flex flex-wrap gap-1 items-center">
            <NavLink to="/admin" end className={cls}>Orders</NavLink>
            <NavLink to="/admin/products" className={cls}>Products</NavLink>
            <NavLink to="/admin/categories" className={cls}>Categories</NavLink>
            <NavLink to="/admin/settings" className={cls}>Settings</NavLink>
            <a href="/" className="px-3 py-1 hover:bg-cream/15 rounded">View site</a>
            <button className="px-3 py-1 bg-mustard text-ink rounded" onClick={() => { setToken(null); setAuthed(false); }}>Log out</button>
          </nav>
        </div>
      </header>
      <div className="strip" />
      <main className="max-w-5xl mx-auto px-4 py-6"><Outlet /></main>
    </div>
  );
}
