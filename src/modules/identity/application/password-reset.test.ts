import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { InvalidStateError } from "@/core/errors/app-error";
import type { User } from "../domain/user";
import { hashResetToken, RequestPasswordReset, ResetPasswordWithToken } from "./password-reset";
import type { PasswordHasher, PasswordResetTokenStore, UserRepository } from "./ports";
import { NO_PROFILE } from "../domain/profile";

const alice: User = {
  id: "u1",
  name: "Alice",
  email: "alice@example.com",
  role: "USER",
  phone: null, ...NO_PROFILE,
  timezone: "Asia/Kolkata",
  isActive: true,
  createdAt: new Date(0),
};

function setup(user: User = alice) {
  let now = new Date("2026-11-26T10:00:00Z");
  const clock = { now: () => now };
  const advance = (ms: number) => (now = new Date(now.getTime() + ms));

  const passwords = new Map<string, string>();
  const users = {
    findById: async (id: string) => (id === user.id ? user : null),
    findByEmail: async (email: string) => (email === user.email ? user : null),
  } as unknown as UserRepository;

  type Row = { id: string; userId: string; tokenHash: string; expiresAt: Date; usedAt: Date | null; createdAt: Date };
  const rows: Row[] = [];
  const tokens: PasswordResetTokenStore = {
    async create(t) {
      rows.push({ ...t, id: `t${rows.length}`, usedAt: null, createdAt: clock.now() });
    },
    async countIssuedSince(userId, since) {
      return rows.filter((r) => r.userId === userId && r.createdAt >= since).length;
    },
    async findUsable(hash, at) {
      const r = rows.find((x) => x.tokenHash === hash && !x.usedAt && x.expiresAt > at);
      return r ? { id: r.id, userId: r.userId } : null;
    },
    async consume(id, userId, passwordHash, at) {
      const r = rows.find((x) => x.id === id && x.userId === userId && !x.usedAt && x.expiresAt > at);
      if (!r) return false;
      passwords.set(userId, passwordHash);
      rows.filter((x) => x.userId === userId && !x.usedAt).forEach((x) => (x.usedAt = at));
      return true;
    },
  };

  const sent: { to: string; link: string }[] = [];
  const mailer = { sendResetLink: async (m: { to: string; link: string }) => void sent.push(m) };
  const hasher: PasswordHasher = { hash: async (p) => `hashed:${p}`, verify: async () => false };

  const request = new RequestPasswordReset(users, tokens, mailer, clock, (t) => `https://app.test/reset-password?token=${t}`);
  const reset = new ResetPasswordWithToken(users, tokens, hasher, clock);
  const tokenFrom = (link: string) => new URL(link).searchParams.get("token")!;
  return { request, reset, sent, rows, passwords, advance, tokenFrom };
}

describe("RequestPasswordReset", () => {
  it("emails a link whose token is stored only as a hash", async () => {
    const { request, sent, rows, tokenFrom } = setup();
    await request.execute("  Alice@Example.com ");
    assert.equal(sent.length, 1);
    const token = tokenFrom(sent[0].link);
    assert.equal(rows[0].tokenHash, hashResetToken(token));
    assert.notEqual(rows[0].tokenHash, token);
  });

  it("does nothing for unknown or suspended accounts", async () => {
    const unknown = setup();
    await unknown.request.execute("nobody@example.com");
    assert.equal(unknown.sent.length, 0);

    const suspended = setup({ ...alice, isActive: false });
    await suspended.request.execute(alice.email);
    assert.equal(suspended.sent.length, 0);
  });

  it("sends at most one email per minute per account", async () => {
    const { request, sent, advance } = setup();
    await request.execute(alice.email);
    await request.execute(alice.email);
    assert.equal(sent.length, 1);
    advance(61_000);
    await request.execute(alice.email);
    assert.equal(sent.length, 2);
  });
});

describe("ResetPasswordWithToken", () => {
  it("sets the new password once, then refuses the same link", async () => {
    const { request, reset, sent, passwords, tokenFrom } = setup();
    await request.execute(alice.email);
    const token = tokenFrom(sent[0].link);

    assert.equal(await reset.isUsable(token), true);
    assert.deepEqual(await reset.execute(token, "new-password"), { email: alice.email });
    assert.equal(passwords.get(alice.id), "hashed:new-password");

    assert.equal(await reset.isUsable(token), false);
    await assert.rejects(reset.execute(token, "again-password"), InvalidStateError);
  });

  it("refuses expired and unknown tokens", async () => {
    const { request, reset, sent, advance, tokenFrom } = setup();
    await request.execute(alice.email);
    advance(61 * 60_000);
    await assert.rejects(reset.execute(tokenFrom(sent[0].link), "new-password"), InvalidStateError);
    await assert.rejects(reset.execute("made-up", "new-password"), InvalidStateError);
    await assert.rejects(reset.execute("", "new-password"), InvalidStateError);
  });

  it("voids older links once a newer one is used", async () => {
    const { request, reset, sent, advance, tokenFrom } = setup();
    await request.execute(alice.email);
    advance(61_000);
    await request.execute(alice.email);
    await reset.execute(tokenFrom(sent[1].link), "new-password");
    await assert.rejects(reset.execute(tokenFrom(sent[0].link), "other-password"), InvalidStateError);
  });
});
