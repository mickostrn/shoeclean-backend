import * as z from "zod";

export const serviceValidation = z.object({
  service_name: z.string().min(3, "Nama layanan minimal 3 karakter"),
  description: z.string().optional(),
  price: z.coerce.number().positive("Harga harus angka positif"),
  estimated_days: z.coerce.number().int().positive().default(2),
});