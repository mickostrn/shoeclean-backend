import { createHash, timingSafeEqual } from "node:crypto";

export type PaymentOutcome = "paid" | "pending" | "failed" | "refunded";

export function verifySignature(body: any, serverKey: string): boolean {
  const { order_id, status_code, gross_amount, signature_key } = body ?? {};

  if (
    typeof order_id !== "string" ||
    typeof status_code !== "string" ||
    typeof gross_amount !== "string" ||
    typeof signature_key !== "string"
  ) {
    return false;
  }

  const expected = createHash("sha512")
    .update(order_id + status_code + gross_amount + serverKey)
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(signature_key.toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}

export function resolveOutcome(
  transactionStatus: string | null | undefined,
  fraudStatus?: string | null,
): PaymentOutcome {
  switch (transactionStatus) {
    case "settlement":
      return "paid";
    case "capture":
      if (fraudStatus === "accept") return "paid";
      return fraudStatus === "challenge" ? "pending" : "failed";
    case "deny":
    case "cancel":
    case "expire":
    case "failure":
      return "failed";
    case "refund":
    case "chargeback":
      return "refunded";
    case "partial_refund":
    case "partial_chargeback":
      return "paid";
    default:
      return "pending";
  }
}
