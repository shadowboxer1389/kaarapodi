export class ApiError extends Error {
  constructor(message: string, public fields?: Record<string, string[]>) { super(message); }
}
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch("/api" + path, { headers: { "Content-Type": "application/json" }, ...init });
  } catch { throw new ApiError("Can't reach the server. Check your connection and try again."); }
  const text = await res.text();
  let body: any = {};
  try { body = JSON.parse(text); }
  catch { if (res.ok) throw new ApiError("The server sent an unexpected reply. Check that the server is running on port 3000."); }
  if (!res.ok) throw new ApiError(body.error ?? "Something went wrong.", body.fields);
  return body as T;
}
export const inr = (n: number) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });