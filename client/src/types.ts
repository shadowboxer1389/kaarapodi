export interface Variant { id: string; label: string; price_inr: number; is_available: boolean }
export interface Product {
  id: string; type: "food" | "podi"; category_id: string | null; name: string; description: string;
  ingredients: string; price_inr: number; image_url: string | null; is_available: boolean; is_featured: boolean;
  product_variants: Variant[];
}
export interface Category { id: string; name: string; type: "food" | "podi"; sort_order: number }
export interface Ordering { open: boolean; reason: string | null; next: string | null; operatingDays: string[]; opensAt: string; closesAt: string }
export interface Settings {
  businessName: string; tagline: string; announcement: string;
  contact: { phone: string; email: string; address: string; instagram: string; whatsapp: string };
  payment: { upi: boolean; upiId: string; cod: boolean; online: boolean };
  ordering: Ordering;
}
export interface OrderView {
  code: string; status: string; total_inr: number; fulfilment: string; payment_method: string; customer_name: string;
  order_items: { name: string; variant_label: string | null; unit_price_inr: number; quantity: number }[];
}
