import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decideRoute, safeCallbackUrl } from "./routing-policy";

describe("decideRoute", () => {
  it("sends anonymous users to login for either portal", () => {
    assert.deepEqual(decideRoute("/admin", null), { type: "login" });
    assert.deepEqual(decideRoute("/appointments/abc", null), { type: "login" });
    assert.deepEqual(decideRoute("/", null), { type: "allow" });
  });

  it("leaves portal choice to the server guards, which read the role fresh", () => {
    // A stale token role must never cause a redirect between portals (loop risk).
    assert.deepEqual(decideRoute("/admin/users", "USER"), { type: "allow" });
    assert.deepEqual(decideRoute("/dashboard", "ADMIN"), { type: "allow" });
    assert.deepEqual(decideRoute("/admin/team", "ADMIN"), { type: "allow" });
  });

  it("sends signed-in users of any role home from auth pages", () => {
    assert.deepEqual(decideRoute("/login", "SUPER_ADMIN"), { type: "redirect", to: "/admin" });
    assert.deepEqual(decideRoute("/register", "ADMIN"), { type: "redirect", to: "/admin" });
  });

  it("does not treat look-alike prefixes as portal paths", () => {
    assert.deepEqual(decideRoute("/administrator", "USER"), { type: "allow" });
  });

  it("bounces signed-in users away from auth pages", () => {
    assert.deepEqual(decideRoute("/login", "USER"), { type: "redirect", to: "/dashboard" });
  });
});

describe("safeCallbackUrl", () => {
  it("only allows same-origin relative paths", () => {
    assert.equal(safeCallbackUrl("/appointments/1"), "/appointments/1");
    assert.equal(safeCallbackUrl("//evil.com"), undefined);
    assert.equal(safeCallbackUrl("javascript:alert(1)"), undefined);
  });

  it("reduces absolute URLs to their path, dropping the host", () => {
    assert.equal(safeCallbackUrl("http://localhost:3000/admin/requests?x=1"), "/admin/requests?x=1");
    assert.equal(safeCallbackUrl("https://evil.com/dashboard"), "/dashboard");
  });
});
