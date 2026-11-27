import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export const JWT_SECRET = process.env.JWT_SECRET || "super-duper-secret-frfr";

export type AuthUser = {
  id_user: number;
  username: string;
  email: string;
  role: "admin" | "kasir" | "washer";
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ success: false, message: "Belum login / Token tidak ada" });
  }

  const token = authHeader.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET) as AuthUser;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Token tidak valid atau expired" });
  }
}