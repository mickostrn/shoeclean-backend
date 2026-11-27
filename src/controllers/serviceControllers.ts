import type { Request, Response } from "express";
import connection from "../db/index.ts";
import { serviceValidation } from "../validations/serviceValidation.ts";

export async function getServices(req: Request, res: Response) {
  try {
    const [services] = await connection.query("select * from services order by service_name");
    res.status(200).json({ success: true, data: services });
  } catch (error) {
    console.error("Get Services Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function postService(req: Request, res: Response) {
  try {
    const validatedData = serviceValidation.safeParse(req.body);
    if (!validatedData.success) {
      return res.status(400).json({ success: false, message: validatedData.error.issues[0].message });
    }

    const { service_name, description, price, estimated_days } = validatedData.data;

    const [result]: any = await connection.execute(
      "insert into services (service_name, description, price, estimated_days) values (?, ?, ?, ?)",
      [service_name, description ?? null, price, estimated_days]
    );

    res.status(201).json({
      success: true,
      message: "Layanan berhasil ditambahkan!",
      data: { id_service: result.insertId, service_name, price }
    });
  } catch (error) {
    console.error("Create Service Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function putService(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const validatedData = serviceValidation.safeParse(req.body);
    if (!validatedData.success) {
      return res.status(400).json({ success: false, message: validatedData.error.issues[0].message });
    }

    const { service_name, description, price, estimated_days } = validatedData.data;

    const [result]: any = await connection.execute(
      "update services set service_name = ?, description = ?, price = ?, estimated_days = ? where id_service = ?",
      [service_name, description || null, price, estimated_days, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Layanan tidak ditemukan!" });
    }

    res.status(200).json({ success: true, message: "Layanan berhasil diperbarui!" });
  } catch (error) {
    console.error("Update Service Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function deleteService(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const [result]: any = await connection.execute("delete from services where id_service = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Layanan tidak ditemukan!" });
    }

    res.status(200).json({ success: true, message: "Layanan berhasil dihapus!" });
  } catch (error: any) {
    // layanan yang sudah dipakai di order_details tidak boleh dihapus (FK restrict)
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(400).json({ success: false, message: "Layanan sudah dipakai di pesanan, tidak bisa dihapus!" });
    }
    console.error("Delete Service Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}
