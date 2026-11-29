import * as z from "zod";

export const serviceValidation = z.object({
  service_name: z.string().min(3, "Service name must be at least 3 characters"),
  description: z.string().optional(),
  price: z.coerce.number().positive("Price must be a positive number"),
  estimated_days: z.coerce.number().int().positive().default(2),
});