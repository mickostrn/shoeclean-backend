import type { NextFunction, Request, Response } from "express";

export function adminMiddleware(req: any, res: Response, next: NextFunction) {
  if (req.user && req.user.role === "admin") {
    // console.log("ADMIN DATANGGG");

    next();
  } else {
    // console.log("lau siapa mpruy");
    return res.status(403).json({
      success: false,
      message: "Access denied! Only admin is allowed to access.",
    });
  }
}
