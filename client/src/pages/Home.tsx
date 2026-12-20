import { Link } from "react-router-dom";
import { useSettings } from "../settings";
import { useFetch } from "../components/useFetch";
import ProductCard from "../components/ProductCard";
import type { Product } from "../types";

export default function Home() {
  const { settings } = useSettings();
  const name = settings?.businessName ?? "Karapodi";
  const { data: featured } = useFetch<Product[]>("/products?featured=true");
  return (
    <>
      <section className="bg-teal text-cream dots py-9 px-4 text-center">
        <div className="max-w-5xl mx-auto border-4 border-mustard p-8 md:p-12" style={{ outline: "3px solid #F6EBD3", outlineOffset: "-14px" }}>
          <span className="inline-block bg-maroon border-2 border-mustard rounded-full px-4 font-bold">Open weekends</span>
          <h1 className="text-mustard text-6xl md:text-8xl my-3" style={{ textShadow: "3px 3px 0 #0B3B2E" }}>{name}</h1>
          <p className="max-w-[46ch] mx-auto text-xl mb-6">{settings?.tagline || "South Indian food and podi, made fresh every weekend."}</p>
          <Link to="/food" className="btn">Explore Our Menu</Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-12">
        <h2 className="title">What would you like today?</h2>
        <p className="text-center mb-7 opacity-85">Two menus, one kitchen. Add to your cart and order for the weekend.</p>
        <div className="grid sm:grid-cols-2 gap-5">
          <Link to="/food" className="bg-maroon text-cream border-[3px] border-ink p-8 text-center hover:-translate-y-1 transition-transform">
            <h3 className="text-mustard text-4xl">Our Food</h3><p className="my-2">Freshly prepared dishes for the weekend.</p>
            <span className="bg-cream text-ink font-bold px-3 py-1">View food menu</span>
          </Link>
          <Link to="/podi" className="bg-forest text-cream border-[3px] border-ink p-8 text-center hover:-translate-y-1 transition-transform">
            <h3 className="text-mustard text-4xl">Our Podi</h3><p className="my-2">Traditional spice powders by the pack.</p>
            <span className="bg-cream text-ink font-bold px-3 py-1">View podi menu</span>
          </Link>
        </div>
      </section>

      {featured && featured.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 pb-12">
          <h2 className="title">Featured</h2>
          <div className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(220px,1fr))] mt-6">{featured.map(p => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      <section className="bg-teal text-cream dots py-12 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-mustard text-3xl md:text-4xl mb-3">About Us</h2>
          <p className="max-w-[60ch] mx-auto">Tell customers who you are, where your recipes come from, and why you cook only on weekends. You can edit the tagline and announcements from the admin settings.</p>
          <div className="grid sm:grid-cols-3 gap-4 mt-7">
            {[["Browse", "Look through the food and podi menus any day."], ["Order", "Add to cart and check out while ordering is open."], ["Collect or receive", "Pick up or get delivery on the weekend."]].map(([t, d]) =>
              <div key={t} className="border-2 border-dashed border-mustard p-4"><b>{t}</b><br />{d}</div>)}
          </div>
        </div>
      </section>
    </>
  );
}
