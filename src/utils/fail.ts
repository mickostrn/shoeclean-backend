import type { Request, Response } from "express";

export async function fail(
  req: Request,
  res: Response,
  status: number,
  message: string,
) {
  res.status(status).json({
    success: false,
    message,
  });
}
