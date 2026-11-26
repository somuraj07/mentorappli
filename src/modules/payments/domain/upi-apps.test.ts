import { test } from "node:test";
import assert from "node:assert/strict";
import { detectPlatform, parseUpiLink, upiAppLinks } from "./upi-apps";

const link = "upi://pay?pa=9398671676-2@ibl&pn=Shaakyia&am=499.37&cu=INR&tn=PAYK7Q2M9XH";

test("parses a gateway link and keeps the exact amount and reference", () => {
  assert.deepEqual(parseUpiLink(link), { pa: "9398671676-2@ibl", pn: "Shaakyia", am: "499.37", cu: "INR", tn: "PAYK7Q2M9XH" });
});

test("rejects anything that isn't a well-formed UPI pay link", () => {
  assert.equal(parseUpiLink("javascript:alert(1)"), null);
  assert.equal(parseUpiLink("upi://pay?pa=bad&am=1.00&tn=PAYX1234"), null);
  assert.equal(parseUpiLink("upi://pay?pa=a@ibl&am=1&tn=PAYX1234"), null); // amount must carry paise
  assert.equal(parseUpiLink("upi://pay?pa=a@ibl&am=1.00&tn=<script>"), null);
  assert.equal(parseUpiLink("upi://pay?pa=a@ibl&am=1.00&tn=PAYX1234&cu=USD"), null);
  assert.equal(parseUpiLink(null), null);
});

test("android links target each app's package and keep amount + note", () => {
  const links = upiAppLinks(parseUpiLink(link)!, "android");
  const gpay = links.find((l) => l.id === "gpay")!;
  assert.match(gpay.href, /^intent:\/\/pay\?/);
  assert.match(gpay.href, /package=com\.google\.android\.apps\.nbu\.paisa\.user;end$/);
  assert.match(gpay.href, /am=499\.37/);
  assert.match(gpay.href, /tn=PAYK7Q2M9XH/);
  assert.equal(links.at(-1)!.href.startsWith("upi://pay?"), true);
});

test("ios uses app schemes; desktop gets none", () => {
  const ios = upiAppLinks(parseUpiLink(link)!, "ios");
  assert.equal(ios.find((l) => l.id === "phonepe")!.href.startsWith("phonepe://pay?"), true);
  assert.deepEqual(upiAppLinks(parseUpiLink(link)!, "other"), []);
});

test("detects platforms", () => {
  assert.equal(detectPlatform("Mozilla/5.0 (Linux; Android 14; Pixel 8)"), "android");
  assert.equal(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), "ios");
  assert.equal(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)"), "other");
});
