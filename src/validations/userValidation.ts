import * as z from "zod";
import { roleSchema } from "./roleValidation.ts";

export const updateRoleValidation = z.object({
  role: roleSchema,
});
