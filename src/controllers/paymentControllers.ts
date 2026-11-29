import "dotenv/config";
import type { Request, Response } from "express";
import midtransClient from "midtrans-client";
import connection from "../db/index.ts";

const snap: any = new midtransClient.Snap({
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === "true",
  serverKey: process.env.MIDTRANS_SERVER_KEY ?? "",
  clientKey: process.env.MIDTRANS_CLIENT_KEY ?? "",
});

async function applyStatus(status: any) {
  const {
    order_id,
    transaction_status,
    fraud_status,
    payment_type,
    gross_amount,
  } = status;

  const paid =
    transaction_status === "settlement" ||
    (transaction_status === "capture" && fraud_status === "accept");

  if (paid) {
    const [result]: any = await connection.execute(
      `update orders set payment_status = 'paid', paid_at = now(), payment_method = ?
       where midtrans_order_id = ? and payment_status = 'unpaid' and round(total_amount) = ?`,
      [payment_type ?? null, order_id, Math.round(Number(gross_amount))],
    );
    console.log(
      "applyStatus paid:",
      order_id,
      gross_amount,
      "rows:",
      result.affectedRows,
    );
  } else if (
    ["deny", "cancel", "expire", "failure"].includes(transaction_status)
  ) {
    await connection.execute(
      `update orders set snap_token = null, redirect_url = null
       where midtrans_order_id = ? and payment_status = 'unpaid'`,
      [order_id],
    );
  }
}

export async function createPayment(req: Request, res: Response) {
  try {
    if (!process.env.MIDTRANS_SERVER_KEY) {
      return res.status(500).json({
        success: false,
        message: "MIDTRANS_SERVER_KEY is not set in .env!",
      });
    }

    const [rows]: any = await connection.execute(
      `select o.*, s.service_name,
              o.snap_created_at > now() - interval 23 hour as snap_valid
       from orders o
       left join order_details od on od.id_order = o.id_order
       left join services s on s.id_service = od.id_service
       where o.id_order = ?`,
      [req.params.id],
    );

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found!" });
    }

    const order = rows[0];

    if (order.payment_status === "paid") {
      return res
        .status(400)
        .json({ success: false, message: "This order is already paid!" });
    }

    if (order.snap_token && order.snap_valid) {
      return res.status(200).json({
        success: true,
        data: {
          snap_token: order.snap_token,
          redirect_url: order.redirect_url,
        },
      });
    }

    const amount = Math.round(Number(order.total_amount));
    const midtransOrderId = `${order.receipt_number}-${Date.now().toString(36)}`;

    const transaction = await snap.createTransaction({
      transaction_details: { order_id: midtransOrderId, gross_amount: amount },
      item_details: [
        {
          id: String(order.id_order),
          price: amount,
          quantity: 1,
          name: String(order.service_name ?? "Shoe cleaning").slice(0, 50),
        },
      ],
      customer_details: {
        first_name: order.customer_name,
        phone: order.customer_phone ?? undefined,
      },
    });

    await connection.execute(
      `update orders set midtrans_order_id = ?, snap_token = ?, redirect_url = ?, snap_created_at = now()
       where id_order = ?`,
      [
        midtransOrderId,
        transaction.token,
        transaction.redirect_url,
        order.id_order,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Payment transaction created successfully!",
      data: {
        snap_token: transaction.token,
        redirect_url: transaction.redirect_url,
      },
    });
  } catch (error: any) {
    console.error("Create Payment Error:", error);
    res.status(error.httpStatusCode ? 502 : 500).json({
      success: false,
      message: error.httpStatusCode
        ? `Midtrans: ${error.message}`
        : "Internal Server Error",
    });
  }
}

export async function notification(req: Request, res: Response) {
  try {
    const status = await snap.transaction.notification(req.body);
    await applyStatus(status);
    res.status(200).json({ success: true });
  } catch (error: any) {
    console.error("Midtrans Notification Error:", error);
    if (
      error.httpStatusCode == 404 ||
      String(error.ApiResponse?.status_code) === "404"
    ) {
      return res.status(200).json({
        success: true,
        message: "Unknown transaction, ignored.",
      });
    }
    res
      .status(500)
      .json({ success: false, message: "Failed to process notification!" });
  }
}

export async function getPayment(req: Request, res: Response) {
  try {
    const sql =
      "select payment_status, payment_method, midtrans_order_id from orders where id_order = ?";
    const [rows]: any = await connection.execute(sql, [req.params.id]);

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found!" });
    }

    let midtransStatus: string | null = null;
    let midtransError: string | null = null;

    if (rows[0].payment_status === "unpaid" && rows[0].midtrans_order_id) {
      try {
        const status = await snap.transaction.status(rows[0].midtrans_order_id);
        midtransStatus = status.transaction_status ?? null;
        await applyStatus(status);
      } catch (error: any) {
        midtransError = String(error.message ?? error);
        console.error(
          "Get Payment Status Error:",
          error.httpStatusCode,
          error.message,
          error.ApiResponse,
        );
      }
      const [fresh]: any = await connection.execute(sql, [req.params.id]);
      rows[0] = fresh[0];
    }

    res.status(200).json({
      success: true,
      data: {
        payment_status: rows[0].payment_status,
        payment_method: rows[0].payment_method,
        midtrans_status: midtransStatus,
        midtrans_error: midtransError,
      },
    });
  } catch (error) {
    console.error("Get Payment Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
}
