import "server-only";
import { z } from "zod";
import { logger } from "@/core/logger";
import { PaymentGatewayError } from "../application/errors";
import type { UpiGateway } from "../application/ports";
import { minorToRupees, rupeesToMinor, type GatewayPayment } from "../domain/payment";

const config = z.object({
  /** Base URL of the self-hosted codemode-upi-pay server, including its /upi path. */
  UPI_GATEWAY_URL: z.url().transform((u) => u.replace(/\/+$/, "")),
  UPI_API_KEY: z.string().min(16, "UPI_API_KEY must be the gateway's API key"),
});

let cached: z.infer<typeof config> | undefined;
function settings() {
  if (cached) return cached;
  const parsed = config.safeParse(process.env);
  if (!parsed.success) {
    logger.error("UPI gateway not configured", { issues: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) });
    throw new PaymentGatewayError();
  }
  cached = parsed.data;
  return cached;
}

// The gateway's private payment record (GET /payments/:id with the API key, and POST /payments).
const wirePayment = z.object({
  id: z.string().regex(/^pay_[a-f0-9]{24}$/),
  status: z.enum(["pending", "paid", "underpaid", "expired"]),
  orderId: z.string().nullish(),
  amount: z.number(),
  payAmount: z.number(),
  paidAmount: z.number().nullish(),
  ref: z.string(),
  link: z.string().nullish(),
  upiId: z.string().nullish(),
  payeeName: z.string().nullish(),
  qr: z.string().nullish(),
  expiresAt: z.string(),
  paidAt: z.string().nullish(),
  utr: z.string().nullish(),
  bank: z.string().nullish(),
  payer: z.string().nullish(),
});

function upiLink(w: z.infer<typeof wirePayment>): string {
  if (w.link) return w.link;
  const q = new URLSearchParams({ pa: w.upiId ?? "", pn: w.payeeName ?? "", am: w.payAmount.toFixed(2), cu: "INR", tn: w.ref });
  return `upi://pay?${q.toString()}`;
}

function normalise(w: z.infer<typeof wirePayment>): GatewayPayment {
  return {
    id: w.id,
    status: w.status,
    orderId: w.orderId ?? null,
    amountMinor: rupeesToMinor(w.amount),
    payAmountMinor: rupeesToMinor(w.payAmount),
    paidAmountMinor: w.paidAmount == null ? null : rupeesToMinor(w.paidAmount),
    ref: w.ref,
    link: upiLink(w),
    qr: w.qr ?? null,
    expiresAt: new Date(w.expiresAt),
    paidAt: w.paidAt ? new Date(w.paidAt) : null,
    utr: w.utr ?? null,
    bank: w.bank ?? null,
    payer: w.payer ?? null,
  };
}

/** HTTP client for a self-hosted codemode-upi-pay server (github.com/codemodeai/codemode-upi-pay). */
export class HttpUpiGateway implements UpiGateway {
  private async call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
    const { UPI_GATEWAY_URL, UPI_API_KEY } = settings();
    let res: Response;
    try {
      res = await fetch(`${UPI_GATEWAY_URL}${path}`, {
        method,
        headers: { Authorization: `Bearer ${UPI_API_KEY}`, "Content-Type": "application/json", Accept: "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
    } catch (error) {
      logger.error("UPI gateway unreachable", { method, path, error });
      throw new PaymentGatewayError(undefined, { cause: error });
    }

    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      /* non-JSON error page */
    }
    if (!res.ok) {
      const err = (json ?? {}) as { error?: string; code?: string };
      logger.error("UPI gateway error", { method, path, status: res.status, code: err.code, error: err.error });
      // Capacity limits are the client's to retry; everything else is ours.
      if (err.code === "TOO_MANY_TRIES") throw new PaymentGatewayError("Too many UTR attempts for this payment. Contact support with your UTR.");
      if (res.status === 429) throw new PaymentGatewayError("Too many payments are open right now. Please try again in a few minutes.");
      if (res.status === 400 && err.code === "BAD_UTR") throw new PaymentGatewayError("A UTR is the 12-digit number in your UPI app's transaction details.");
      throw new PaymentGatewayError();
    }
    return json as T;
  }

  private parse(json: unknown, context: string): GatewayPayment {
    const parsed = wirePayment.safeParse(json);
    if (!parsed.success) {
      logger.error("UPI gateway returned an unexpected payment shape", { context, issues: parsed.error.issues.slice(0, 5) });
      throw new PaymentGatewayError();
    }
    return normalise(parsed.data);
  }

  async createPayment(input: { orderId: string; amountMinor: number; customer: string; note: string; metadata: Record<string, string> }) {
    const json = await this.call("POST", "/payments", {
      amount: minorToRupees(input.amountMinor),
      orderId: input.orderId,
      customer: input.customer,
      note: input.note,
      metadata: input.metadata,
    });
    return this.parse(json, "create");
  }

  async getPayment(providerPaymentId: string) {
    if (!/^pay_[a-f0-9]{24}$/.test(providerPaymentId)) throw new PaymentGatewayError();
    return this.parse(await this.call("GET", `/payments/${providerPaymentId}`), "get");
  }

  async submitUtr(providerPaymentId: string, utr: string) {
    const res = await this.call<{ result?: string; message?: string; triesLeft?: number }>("POST", `/payments/${providerPaymentId}/utr`, { utr });
    return { result: res.result ?? "unknown", message: res.message ?? "", triesLeft: res.triesLeft ?? null };
  }
}
