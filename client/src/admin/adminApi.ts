import { ApiError } from "../api";

const KEY = "karapodi-admin-token";
export const getToken = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
export const setToken = (t: string | null) => { try { t ? sessionStorage.setItem(KEY, t) : sessionStorage.removeItem(KEY); } catch { /* ignore */ } };

export async function adminApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Bearer ${getToken() ?? ""}` };
  if (!(init.body instanceof FormData)) headers["Content-Type"] = "application/json";
  let res: Response;
  try { res = await fetch("/api/admin" + path, { ...init, headers }); }
  catch { throw new ApiError("Can't reach the server. Check your connection and try again."); }
  const body = await res.json().catch(() => ({}));
  if (res.ok && (body === null || typeof body !== "object")) throw new ApiError("The server sent an unexpected reply.");
  if (res.status === 401 && path !== "/login") { setToken(null); window.dispatchEvent(new Event("admin-logout")); }
  if (!res.ok) throw new ApiError((body.error ?? "Something went wrong.") + (body.detail ? ` Details: ${body.detail}` : ""), body.fields);
  return body as T;
}