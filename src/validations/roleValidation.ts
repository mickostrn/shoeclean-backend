import * as z from "zod";

export const assignableRoles = ["kasir", "washer"] as const;
export type AssignableRole = (typeof assignableRoles)[number];

const adminMessage =
  "Role 'admin' tidak boleh didaftarkan atau diberikan lewat aplikasi. Akun admin hanya bisa dibuat langsung di database!";
const invalidMessage =
  "Role tidak valid! Role yang diperbolehkan hanya 'kasir' atau 'washer'.";

export const roleSchema = z
  .any()
  .superRefine((value, ctx) => {
    if (value === "admin") {
      ctx.addIssue({ code: "custom", message: adminMessage });
    } else if (!assignableRoles.includes(value)) {
      ctx.addIssue({ code: "custom", message: invalidMessage });
    }
  })
  .transform((value) => value as AssignableRole);
