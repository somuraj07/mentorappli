import { test } from "node:test";
import assert from "node:assert/strict";
import { rupeesToMinor, settle, type GatewayPayment, type PaymentSnapshot } from "./payment";

const now = new Date("2026-11-26T10:00:00Z");
const payment: PaymentSnapshot = { id: "ord_1", status: "PENDING", amountMinor: 49_900, providerPaymentId: "pay_abc" };
const gw = (over: Partial<GatewayPayment> = {}): GatewayPayment => ({
  id: "pay_abc",
  status: "pending",
  orderId: "ord_1",
  amountMinor: 49_900,
  payAmountMinor: 49_937,
  paidAmountMinor: null,
  ref: "PAYX",
  link: "upi://pay?x",
  qr: null,
  expiresAt: new Date("2026-11-26T10:10:00Z"),
  paidAt: null,
  utr: null,
  bank: null,
  payer: null,
  ...over,
});

test("rupees convert to paise without float drift", () => {
  assert.equal(rupeesToMinor(499.37), 49_937);
  assert.equal(rupeesToMinor(0.29), 29);
  assert.equal(rupeesToMinor(1234.56), 123_456);
});

test("pending stays pending", () => {
  assert.deepEqual(settle(payment, gw(), now), { kind: "none" });
});

test("paid with a covering amount settles as paid", () => {
  const paidAt = new Date("2026-11-26T10:03:00Z");
  const s = settle(payment, gw({ status: "paid", paidAmountMinor: 49_937, paidAt, utr: "123456789012" }), now);
  assert.equal(s.kind, "paid");
  assert.equal(s.kind === "paid" && s.paidAmountMinor, 49_937);
  assert.equal(s.kind === "paid" && s.paidAt, paidAt);
});

test("a 'paid' label with too little money is treated as underpaid", () => {
  assert.equal(settle(payment, gw({ status: "paid", paidAmountMinor: 40_000 }), now).kind, "underpaid");
  assert.equal(settle(payment, gw({ status: "paid", paidAmountMinor: null }), now).kind, "underpaid");
});

test("readings for another order, payment or price are rejected", () => {
  assert.equal(settle(payment, gw({ id: "pay_other", status: "paid", paidAmountMinor: 49_937 }), now).kind, "mismatch");
  assert.equal(settle(payment, gw({ orderId: "ord_2", status: "paid", paidAmountMinor: 49_937 }), now).kind, "mismatch");
  assert.equal(settle(payment, gw({ amountMinor: 100, status: "paid", paidAmountMinor: 49_937 }), now).kind, "mismatch");
  assert.equal(settle({ ...payment, providerPaymentId: null }, gw({ status: "paid" }), now).kind, "mismatch");
});

test("expiry only moves a pending payment; a late payment still settles an expired one", () => {
  assert.equal(settle(payment, gw({ status: "expired" }), now).kind, "expired");
  assert.equal(settle({ ...payment, status: "EXPIRED" }, gw({ status: "expired" }), now).kind, "none");
  assert.equal(settle({ ...payment, status: "EXPIRED" }, gw({ status: "paid", paidAmountMinor: 49_937 }), now).kind, "paid");
});

test("settled payments are terminal", () => {
  for (const status of ["PAID", "UNDERPAID", "FAILED"] as const) {
    assert.deepEqual(settle({ ...payment, status }, gw({ status: "paid", paidAmountMinor: 49_937 }), now), { kind: "none" });
  }
});
