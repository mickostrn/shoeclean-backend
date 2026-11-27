import * as z from "zod";

export const updateRoleValidation = z.object({
  role: z.enum(["admin", "kasir", "washer"]),
});
