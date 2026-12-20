import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export interface CartLine { key: string; productId: string; variantId?: string; name: string; variantLabel?: string; price: number; qty: number }
interface CartCtx {
  lines: CartLine[]; count: number; total: number;
  add: (l: Omit<CartLine, "key" | "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void; remove: (key: string) => void; clear: () => void;
}
const Ctx = createContext<CartCtx>(null!);
const KEY = "karapodi-cart";

function load(): CartLine[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage unavailable */ } }, [lines]);
  const value: CartCtx = {
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    total: lines.reduce((n, l) => n + l.qty * l.price, 0),
    add: (l, qty = 1) => setLines(cur => {
      const key = l.productId + ":" + (l.variantId ?? "");
      return cur.some(c => c.key === key)
        ? cur.map(c => c.key === key ? { ...c, qty: Math.min(50, c.qty + qty), price: l.price } : c)
        : [...cur, { ...l, key, qty }];
    }),
    setQty: (key, qty) => setLines(cur => qty < 1 ? cur.filter(c => c.key !== key) : cur.map(c => c.key === key ? { ...c, qty: Math.min(50, qty) } : c)),
    remove: key => setLines(cur => cur.filter(c => c.key !== key)),
    clear: () => setLines([]),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useCart = () => useContext(Ctx);
