import * as z from "zod";

export const assignableRoles = ["kasir", "washer"] as const;
export type AssignableRole = (typeof assignableRoles)[number];

const adminMessage =
  "Role 'admin' tidak boleh didaftarkan atau diberikan lewat aplikasi. Akun admin hanya bisa dibuat langsung di database!";
const invalidMessage =
  "Role tidak valid! Role yang diperbolehkan hanya 'kasir' atau 'washer'.";

export const roleSchema = z
  .enum(["kasir", "washer"], {
    message:
      "Role tidak valid! Role yang diperbolehkan hanya 'kasir' atau 'washer'.",
  })
  .refine((val) => val !== ("admin" as any), {
    message:
      "Role 'admin' tidak boleh didaftarkan atau diberikan lewat aplikasi.",
  });
