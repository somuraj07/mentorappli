import { test } from "node:test";
import assert from "node:assert/strict";
import { signUpiWebhook, verifyUpiSignature } from "./webhook-signature";

const secret = "whsec_test";
const body = JSON.stringify({ event: "payment.paid", createdAt: "2026-11-26T10:00:00Z", data: { id: "pay_abc" } });
const t = 1_800_000_000;

test("accepts a valid signature inside the window", () => {
  assert.equal(verifyUpiSignature(body, signUpiWebhook(body, secret, t), secret, { nowSeconds: t + 10 }), true);
});

test("rejects a tampered body, wrong secret, or stale timestamp", () => {
  const header = signUpiWebhook(body, secret, t);
  assert.equal(verifyUpiSignature(body.replace("paid", "PAID"), header, secret, { nowSeconds: t }), false);
  assert.equal(verifyUpiSignature(body, header, "other", { nowSeconds: t }), false);
  assert.equal(verifyUpiSignature(body, header, secret, { nowSeconds: t + 301 }), false);
});

test("rejects missing or malformed headers and an empty secret", () => {
  assert.equal(verifyUpiSignature(body, null, secret), false);
  assert.equal(verifyUpiSignature(body, "garbage", secret), false);
  assert.equal(verifyUpiSignature(body, `t=${t},v1=zz`, secret, { nowSeconds: t }), false);
  assert.equal(verifyUpiSignature(body, signUpiWebhook(body, "", t), "", { nowSeconds: t }), false);
});
