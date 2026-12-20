import { useEffect, useState, type FormEvent } from "react";
import { adminApi } from "./adminApi";

type S = Record<string, any>;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function Settings() {
  const [s, setS] = useState<S | null>(null); const [err, setErr] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { adminApi<S>("/settings").then(d => setS({ ...d, open_time: d.open_time.slice(0, 5), close_time: d.close_time.slice(0, 5) })).catch(e => setErr(e.message)); }, []);
  if (!s) return <p>{err || "Loading settings…"}</p>;
  const set = (k: string, v: unknown) => { setS({ ...s, [k]: v }); setMsg(""); };
  const text = (k: string, l: string, ph = "") => <div><label className="label" htmlFor={k}>{l}</label><input id={k} className="field" placeholder={ph} value={s[k] ?? ""} onChange={e => set(k, e.target.value)} /></div>;

  const save = async (e: FormEvent) => {
    e.preventDefault(); setErr(""); setMsg("");
    if (s.close_time <= s.open_time) return setErr("Closing time must be after opening time.");
    if (s.upi_enabled && !s.upi_id.trim()) return setErr("Enter your UPI ID, or turn UPI off.");
    setBusy(true);
    try { const { id, ...body } = s; await adminApi("/settings", { method: "PUT", body: JSON.stringify(body) }); setMsg("Settings saved. The website is updated."); }
    catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="space-y-8 max-w-2xl">
      <h1 className="text-maroon text-3xl">Business settings</h1>
      <section className="space-y-3 border-2 border-ink bg-cream p-4">
        <h2 className="text-xl">Ordering schedule</h2>
        <label className="block"><input type="checkbox" checked={s.ordering_enabled} onChange={e => set("ordering_enabled", e.target.checked)} /> Ordering is switched on (turn off to pause all orders)</label>
        <fieldset><legend className="label">Operating days</legend>
          <div className="flex flex-wrap gap-x-4">{DAYS.map((d, i) => <label key={d}><input type="checkbox" checked={s.operating_days.includes(i)}
            onChange={e => set("operating_days", e.target.checked ? [...s.operating_days, i].sort() : s.operating_days.filter((x: number) => x !== i))} /> {d}</label>)}</div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="ot">Ordering opens</label><input id="ot" type="time" className="field" value={s.open_time} onChange={e => set("open_time", e.target.value)} /></div>
          <div><label className="label" htmlFor="ct">Ordering closes</label><input id="ct" type="time" className="field" value={s.close_time} onChange={e => set("close_time", e.target.value)} /></div>
        </div>
        {text("timezone", "Timezone", "Asia/Kolkata")}
      </section>
      <section className="space-y-3 border-2 border-ink bg-cream p-4">
        <h2 className="text-xl">Website text</h2>
        {text("business_name", "Business name")}{text("tagline", "Tagline")}{text("announcement", "Announcement banner (leave empty for none)")}
      </section>
      <section className="space-y-3 border-2 border-ink bg-cream p-4">
        <h2 className="text-xl">Contact</h2>
        {text("contact_phone", "Phone")}{text("contact_email", "Email")}{text("contact_address", "Address / pickup location")}
        {text("whatsapp", "WhatsApp number or link", "919876543210")}{text("instagram", "Instagram link", "https://instagram.com/…")}
      </section>
      <section className="space-y-3 border-2 border-ink bg-cream p-4">
        <h2 className="text-xl">Payment options</h2>
        <label className="block"><input type="checkbox" checked={s.cod_enabled} onChange={e => set("cod_enabled", e.target.checked)} /> Cash on delivery / pay on pickup</label>
        <label className="block"><input type="checkbox" checked={s.upi_enabled} onChange={e => set("upi_enabled", e.target.checked)} /> UPI (manual: customer pays you and shares a screenshot)</label>
        {s.upi_enabled && text("upi_id", "UPI ID", "name@bank")}
      </section>
      {err && <p className="err font-semibold" role="alert">{err}</p>}
      {msg && <p className="text-forest font-semibold" role="status">{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
