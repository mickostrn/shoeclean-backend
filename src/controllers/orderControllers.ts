import type { Request, Response } from "express";
import connection from "../db/index.ts";
import { createOrderValidation, updateOrderStatusValidation } from "../validations/orderValidation.ts";

const orderFlow = ["diterima", "dicuci", "dikeringkan", "dicek", "selesai"];

const generateReceiptNumber = async (conn: any) => {
  const wib = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const dateStr = wib.toISOString().slice(0, 10).replace(/-/g, "");
  const prefix = `SC-${dateStr}-`;
  const [rows]: any = await conn.execute(
    "select count(*) as total from orders where receipt_number like ?",
    [`${prefix}%`],
  );
  return `${prefix}${String(rows[0].total + 1).padStart(3, "0")}`;
};

export async function getOrders(req: Request, res: Response) {
  try {
    const [orders] = await connection.query(`
      select o.*, u.username as kasir_name, 
             od.shoe_brand, od.shoe_color, od.notes, od.before_image_url, od.after_image_url,
             s.service_name, s.price, s.estimated_days
      from orders o
      left join users u on u.id_user = o.id_user
      left join order_details od on od.id_order = o.id_order
      left join services s on s.id_service = od.id_service
      order by o.created_at desc
    `);

    res.status(200).json({ success: true, data: orders });
  } catch (error) {
    console.error("Get Orders Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function getOrderLogs(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const [logs] = await connection.execute(`
      select l.id_log, l.status, l.created_at, u.username as changed_by_name
      from order_logs l
      left join users u on u.id_user = l.changed_by
      where l.id_order = ?
      order by l.created_at asc, l.id_log asc
    `, [id]);

    res.status(200).json({ success: true, data: logs });
  } catch (error) {
    console.error("Get Order Logs Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function trackOrderByReceipt(req: Request, res: Response) {
  try {
    const { receipt } = req.params;
    const [orders]: any = await connection.execute(`
      select o.receipt_number, o.customer_name,
             o.order_status, o.payment_status, o.total_amount, o.created_at,
             od.shoe_brand, od.shoe_color, od.notes, od.before_image_url, od.after_image_url,
             s.service_name
      from orders o
      left join order_details od on od.id_order = o.id_order
      left join services s on s.id_service = od.id_service
      where o.receipt_number = ?
    `, [receipt]);

    if (orders.length === 0) {
      return res.status(404).json({ success: false, message: "Nomor resi tidak ditemukan!" });
    }

    res.status(200).json({ success: true, data: orders[0] });
  } catch (error) {
    console.error("Track Order Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function postOrder(req: Request, res: Response) {
  const conn: any = await connection.getConnection();
  try {
    const validatedData = createOrderValidation.safeParse(req.body);
    if (!validatedData.success) {
      conn.release();
      return res.status(400).json({ success: false, message: validatedData.error.issues[0].message });
    }

    const { customer_name, customer_phone, id_service, shoe_brand, shoe_color, notes } = validatedData.data;

    if (!req.file) {
      conn.release();
      return res.status(400).json({ success: false, message: "Foto sebelum dicuci wajib diunggah!" });
    }

    const [services]: any = await conn.execute("select price from services where id_service = ?", [id_service]);
    if (services.length === 0) {
      conn.release();
      return res.status(404).json({ success: false, message: "Layanan tidak ditemukan!" });
    }

    const totalAmount = services[0].price;
    const beforeImageUrl = req.file ? req.file.path : null;

    await conn.beginTransaction();

    const receiptNumber = await generateReceiptNumber(conn);

    const [orderResult]: any = await conn.execute(`
      insert into orders (receipt_number, customer_name, customer_phone, id_user, total_amount, payment_status, order_status)
      values (?, ?, ?, ?, ?, 'unpaid', 'diterima')
    `, [receiptNumber, customer_name, customer_phone || null, req.user!.id_user, totalAmount]);

    const orderId = orderResult.insertId;

    await conn.execute(`
      insert into order_details (id_order, id_service, shoe_brand, shoe_color, notes, before_image_url)
      values (?, ?, ?, ?, ?, ?)
    `, [orderId, id_service, shoe_brand, shoe_color || null, notes || null, beforeImageUrl]);

    await conn.execute(`
      insert into order_logs (id_order, status, changed_by)
      values (?, 'diterima', ?)
    `, [orderId, req.user!.id_user]);

    await conn.commit();
    conn.release();

    res.status(201).json({
      success: true,
      message: "Pesanan berhasil dibuat!",
      data: { id_order: orderId, receipt_number: receiptNumber }
    });
  } catch (error) {
    await conn.rollback();
    conn.release();
    console.error("Create Order Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function updateOrderStatus(req: Request, res: Response) {
  const conn: any = await connection.getConnection();
  try {
    const { id } = req.params;
    const validatedData = updateOrderStatusValidation.safeParse(req.body);
    
    if (!validatedData.success) {
      conn.release();
      return res.status(400).json({ success: false, message: validatedData.error.issues[0].message });
    }

    const { order_status, payment_status } = validatedData.data;
    const afterImageUrl = req.file ? req.file.path : null;
    const role = req.user!.role;

    if (!order_status && !payment_status && !afterImageUrl) {
      conn.release();
      return res.status(400).json({ success: false, message: "Tidak ada data yang diubah!" });
    }

    if (payment_status && !["kasir", "admin"].includes(role)) {
      conn.release();
      return res.status(403).json({ success: false, message: "Hanya kasir atau admin yang boleh mengubah status pembayaran!" });
    }

    const [existing]: any = await conn.execute(`
      select o.order_status, od.after_image_url
      from orders o
      left join order_details od on od.id_order = o.id_order
      where o.id_order = ?
    `, [id]);
    if (existing.length === 0) {
      conn.release();
      return res.status(404).json({ success: false, message: "Pesanan tidak ditemukan!" });
    }

    if (order_status) {
      const expectedNext = orderFlow[orderFlow.indexOf(existing[0].order_status) + 1];
      if (order_status !== expectedNext) {
        conn.release();
        return res.status(400).json({ success: false, message: `Status harus berurutan, langkah berikutnya: ${expectedNext ?? "tidak ada (pesanan sudah selesai)"}!` });
      }

      const allowedRoles = order_status === "selesai" ? ["admin"] : ["washer", "admin"];
      if (!allowedRoles.includes(role)) {
        conn.release();
        return res.status(403).json({
          success: false,
          message: order_status === "selesai"
            ? "Pengecekan akhir dan penyelesaian pesanan hanya boleh dilakukan admin!"
            : "Hanya washer atau admin yang boleh mengubah status pengerjaan!",
        });
      }

      if (order_status === "selesai" && !afterImageUrl && !existing[0].after_image_url) {
        conn.release();
        return res.status(400).json({ success: false, message: "Foto sesudah dicuci wajib diunggah saat menyelesaikan pesanan!" });
      }
    }

    if (afterImageUrl && order_status !== "selesai") {
      conn.release();
      return res.status(400).json({ success: false, message: "Foto sesudah hanya diunggah saat pesanan diselesaikan!" });
    }

    await conn.beginTransaction();

    await conn.execute(`
      update orders 
      set order_status = coalesce(?, order_status),
          payment_status = coalesce(?, payment_status)
      where id_order = ?
    `, [order_status ?? null, payment_status ?? null, id]);

    if (afterImageUrl) {
      await conn.execute(`
        update order_details
        set after_image_url = ?
        where id_order = ?
      `, [afterImageUrl, id]);
    }

    if (order_status) {
      await conn.execute(`
        insert into order_logs (id_order, status, changed_by)
        values (?, ?, ?)
      `, [id, order_status, req.user!.id_user]);
    }

    await conn.commit();
    conn.release();

    res.status(200).json({ success: true, message: "Status pesanan berhasil diperbarui!" });
  } catch (error) {
    await conn.rollback();
    conn.release();
    console.error("Update Status Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}

export async function deleteOrder(req: Request, res: Response) {
  const conn: any = await connection.getConnection();
  try {
    const { id } = req.params;
    await conn.beginTransaction();

    const [result]: any = await conn.execute(
      "delete from orders where id_order = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ success: false, message: "Pesanan tidak ditemukan!" });
    }

    await conn.commit();
    conn.release();

    res.status(200).json({
      success: true,
      message: "Pesanan berhasil dihapus!",
    });
  } catch (error) {
    await conn.rollback();
    conn.release();
    console.error("Delete Order Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}