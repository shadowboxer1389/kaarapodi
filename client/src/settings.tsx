import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import type { Settings } from "./types";

const Ctx = createContext<{ settings: Settings | null; error: string }>({ settings: null, error: "" });

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const load = () => api<Settings>("/settings").then(s => { setSettings(s); setError(""); }).catch(e => setError(e.message));
    load();
    const t = setInterval(load, 60_000); // keeps the open/closed status fresh
    return () => clearInterval(t);
  }, []);
  return <Ctx.Provider value={{ settings, error }}>{children}</Ctx.Provider>;
}
export const useSettings = () => useContext(Ctx);
