import { timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";

const secret = process.env.JWT_SECRET;
const adminPassword = process.env.ADMIN_PASSWORD;
if (!secret || !adminPassword) throw new Error("Missing JWT_SECRET or ADMIN_PASSWORD");

export function checkPassword(input: string) {
  const a = Buffer.from(input), b = Buffer.from(adminPassword!);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const signToken = () => jwt.sign({ role: "admin" }, secret!, { expiresIn: "12h" });

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  try {
    if (!token) throw new Error();
    const p = jwt.verify(token, secret!) as { role?: string };
    if (p.role !== "admin") throw new Error();
    next();
  } catch {
    res.status(401).json({ error: "Admin login required." });
  }
}
