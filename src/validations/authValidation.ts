import * as z from "zod";

export const registerValidation = z.object({
  username: z
    .string()
    .min(3, "username minimal 3 karakter")
    .max(50, "username maksimal 50 karakter"),
  email: z.string().email("format email tidak valid"),
  password: z.string().min(6, "password minimal 6 karakter"),
  role: z.enum(["admin", "kasir", "washer"]).optional(),
});

export const loginValidation = z.object({
  email: z.string().email("format email tidak valid"),
  password: z.string().min(1, "password wajib diisi"),
});