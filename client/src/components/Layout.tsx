import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useCart } from "../cart";
import { useSettings } from "../settings";

export function StatusBanner() {
  const { settings, error } = useSettings();
  if (error && !settings) return <div className="bg-maroon text-cream text-center py-2 px-4">{error}</div>;
  if (!settings) return <div className="bg-mustard h-12" />;
  const o = settings.ordering;
  return (
    <div className="bg-mustard border-b-[3px] border-ink py-3 px-4">
      <div className="max-w-5xl mx-auto flex flex-wrap gap-x-6 gap-y-2 justify-center items-center text-center">
        <span className={`font-bold px-3 rounded-full border-2 border-ink text-cream ${o.open ? "bg-forest" : "bg-maroon"}`}>
          {o.open ? "Ordering is open" : "Ordering is closed"}
        </span>
        <span>{o.open ? `Orders close today at ${o.closesAt}.` : o.next ? `Next ordering window: ${o.next}.` : o.reason}</span>
        <span><b>Open:</b> {o.operatingDays.join(", ") || "not set"}</span>
        {settings.announcement && <span className="w-full font-semibold">{settings.announcement}</span>}
      </div>
    </div>
  );
}

export default function Layout() {
  const { count } = useCart();
  const { settings } = useSettings();
  const { pathname } = useLocation();
useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const name = settings?.businessName ?? "Karapodi";
  const link = ({ isActive }: { isActive: boolean }) => `px-3 py-1 rounded ${isActive ? "bg-cream/20" : "hover:bg-cream/15"}`;
  const c = settings?.contact;
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-forest text-cream font-semibold" style={{ paddingTop: "env(safe-area-inset-top,0px)" }}>
        <div className="max-w-5xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="font-display text-2xl text-mustard">{name}</Link>
          <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
            <NavLink to="/" end className={link}>Home</NavLink>
            <NavLink to="/food" className={link}>Food</NavLink>
            <NavLink to="/podi" className={link}>Podi</NavLink>
            <Link to="/cart" className="bg-mustard text-ink font-bold px-3 py-1 rounded" aria-label={`Cart, ${count} items`}>
              Cart <span className="bg-maroon text-cream rounded-full px-2 ml-1 text-sm">{count}</span>
            </Link>
          </nav>
        </div>
      </header>
      <div className="strip" />
      <StatusBanner />
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-forest text-cream">
        <div className="strip" />
        <div className="max-w-5xl mx-auto px-4 py-8 grid gap-6 sm:grid-cols-3">
          <div><h3 className="text-mustard text-xl mb-1">{name}</h3><p>{settings?.tagline}</p></div>
          <div><h3 className="text-mustard text-xl mb-1">Contact</h3>
            {c?.phone && <p>Phone: <a href={`tel:${c.phone}`}>{c.phone}</a></p>}
            {c?.email && <p>Email: <a href={`mailto:${c.email}`}>{c.email}</a></p>}
            {c?.address && <p>{c.address}</p>}
            {!c?.phone && !c?.email && !c?.address && <p className="opacity-70">Contact details coming soon.</p>}</div>
          <div><h3 className="text-mustard text-xl mb-1">Follow</h3>
            {c?.instagram && <p><a href={c.instagram}>Instagram</a></p>}
            {c?.whatsapp && <p><a href={whatsappLink(c.whatsapp)}>WhatsApp</a></p>}</div>
        </div>
      </footer>
    </div>
  );
}

export function whatsappLink(v: string, text?: string) {
  const base = /^https?:/.test(v) ? v : `https://wa.me/${v.replace(/\D/g, "")}`;
  return text ? `${base}${base.includes("?") ? "&" : "?"}text=${encodeURIComponent(text)}` : base;
}
