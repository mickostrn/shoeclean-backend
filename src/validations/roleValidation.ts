import * as z from "zod";

export const assignableRoles = ["kasir", "washer"] as const;
export type AssignableRole = (typeof assignableRoles)[number];

const adminMessage =
  "Role 'admin' cannot be registered or assigned through the app. Admin accounts can only be created directly in the database!";
const invalidMessage =
  "Invalid role! Allowed roles are only 'kasir' or 'washer'.";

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