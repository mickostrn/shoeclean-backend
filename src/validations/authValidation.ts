import * as z from "zod";
import { roleSchema } from "./roleValidation.ts";

export const registerValidation = z.object({
  username: z
    .string()
    .min(3, "username must be at least 3 characters")
    .max(50, "username must be at most 50 characters"),
  email: z.string().email("invalid email format"),
  password: z.string().min(6, "password must be at least 6 characters"),
  role: roleSchema.optional(),
});

export const loginValidation = z.object({
  email: z.string().email("invalid email format"),
  password: z.string().min(1, "password is required"),
});