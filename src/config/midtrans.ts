import "dotenv/config";

export class MidtransError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getMidtransConfig() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const clientKey = process.env.MIDTRANS_CLIENT_KEY;
  const isProduction =
    String(process.env.MIDTRANS_IS_PRODUCTION).toLowerCase() === "true";

  if (!serverKey || !clientKey) {
    throw new MidtransError(
      500,
      "Midtrans configuration is incomplete! Fill in MIDTRANS_SERVER_KEY and MIDTRANS_CLIENT_KEY in the .env file.",
    );
  }

  return {
    serverKey,
    clientKey,
    isProduction,
    snapUrl: isProduction
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions",
    coreUrl: isProduction
      ? "https://api.midtrans.com/v2"
      : "https://api.sandbox.midtrans.com/v2",
  };
}

async function midtransFetch(
  url: string,
  serverKey: string,
  init: RequestInit,
) {
  const auth = Buffer.from(`${serverKey}:`).toString("base64");

  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`,
      },
      signal: AbortSignal.timeout(15000),
    });
    const body: any = await response.json().catch(() => null);
    return { httpStatus: response.status, body };
  } catch (error) {
    console.error("Midtrans Request Error:", error);
    throw new MidtransError(
      502,
      "Unable to connect to Midtrans, please try again in a moment!",
    );
  }
}

export type SnapPayload = {
  transaction_details: { order_id: string; gross_amount: number };
  item_details?: {
    id: string;
    price: number;
    quantity: number;
    name: string;
  }[];
  customer_details?: { first_name: string; phone?: string };
  expiry?: { unit: "minutes" | "hours" | "days"; duration: number };
};

export async function createSnapTransaction(payload: SnapPayload) {
  const config = getMidtransConfig();
  const { httpStatus, body } = await midtransFetch(
    config.snapUrl,
    config.serverKey,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );

  if (httpStatus >= 400 || !body?.token || !body?.redirect_url) {
    const detail = Array.isArray(body?.error_messages)
      ? body.error_messages.join(", ")
      : "unrecognized response";
    console.error("Midtrans Snap Error:", httpStatus, body);
    throw new MidtransError(
      502,
      `Midtrans rejected transaction creation: ${detail}`,
    );
  }

  return {
    token: body.token as string,
    redirect_url: body.redirect_url as string,
  };
}

export type MidtransStatus = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  transaction_id?: string;
  transaction_status: string;
  fraud_status?: string;
  payment_type?: string;
};

export async function getTransactionStatus(
  midtransOrderId: string,
): Promise<MidtransStatus | null> {
  const config = getMidtransConfig();
  const url = `${config.coreUrl}/${encodeURIComponent(midtransOrderId)}/status`;
  const { httpStatus, body } = await midtransFetch(url, config.serverKey, {
    method: "GET",
  });

  if (body?.transaction_status) return body as MidtransStatus;

  if (httpStatus === 404 || String(body?.status_code) === "404") return null;

  console.error("Midtrans Status Error:", httpStatus, body);
  throw new MidtransError(
    502,
    "Failed to fetch transaction status from Midtrans!",
  );
}