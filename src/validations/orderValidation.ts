import * as z from "zod";

export const createOrderValidation = z.object({
  customer_name: z.string().min(3, "Customer name must be at least 3 characters"),
  customer_phone: z.string().optional(),
  id_service: z.coerce.number().int().positive("Invalid service ID"),
  shoe_brand: z.string().min(2, "Shoe brand is required"),
  shoe_color: z.string().optional(),
  notes: z.string().optional(),
});

export const updateOrderStatusValidation = z.object({
  order_status: z.enum(["diterima", "dicuci", "dikeringkan", "dicek", "selesai"]).optional(),
  payment_status: z.enum(["unpaid", "paid"]).optional(),
});