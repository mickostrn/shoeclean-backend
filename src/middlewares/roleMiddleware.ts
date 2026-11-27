import type { NextFunction, Response } from "express";

export function roleMiddleware(allowedRoles: ("admin" | "kasir" | "washer")[]) {
  return (req: any, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak! Role '${req.user?.role || "unknown"}' tidak memiliki izin untuk mengakses endpoint ini.`,
      });
    }
    next();
  };
}