import * as z from "zod";

export const createOrderValidation = z.object({
  customer_name: z.string().min(3, "Nama pelanggan minimal 3 karakter"),
  customer_phone: z.string().optional(),
  id_service: z.coerce.number().int().positive("ID layanan tidak valid"),
  shoe_brand: z.string().min(2, "Merk sepatu wajib diisi"),
  shoe_color: z.string().optional(),
  notes: z.string().optional(),
});

export const updateOrderStatusValidation = z.object({
  order_status: z.enum(["diterima", "dicuci", "dikeringkan", "dicek", "selesai"]).optional(),
  payment_status: z.enum(["unpaid", "paid"]).optional(),
});