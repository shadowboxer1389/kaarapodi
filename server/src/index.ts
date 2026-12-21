import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { publicRouter } from "./routes/public.js";
import { adminRouter } from "./routes/admin.js";
import { webhookHandler } from "./razorpay.js";

const app = express();
app.set("trust proxy", 1); // Render sits behind a proxy
app.use(helmet({ contentSecurityPolicy: false }));
app.post("/api/razorpay/webhook", express.raw({ type: "application/json", limit: "200kb" }), webhookHandler); // needs the raw body
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/orders", rateLimit({ windowMs: 60_000, limit: 20, skip: r => r.method === "GET" }));
app.use("/api", publicRouter);
app.use("/api/admin", adminRouter);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found." }));

// Serves the built React app in production (added in stage 2)
const here = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(here, "../../client/dist");
app.use(express.static(clientDir));
app.get("*", (_req, res) => res.sendFile(path.join(clientDir, "index.html"), err => { if (err) res.status(404).end(); }));

app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  // Technical detail is only sent to the admin screens, never to customers.
  const detail = req.originalUrl.startsWith("/api/admin") ? (err as { message?: string })?.message : undefined;
  res.status(500).json({ error: "Something went wrong. Please try again.", detail });
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`Server listening on ${port}`));