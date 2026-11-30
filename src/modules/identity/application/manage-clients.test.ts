import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ForbiddenError } from "@/core/errors/app-error";
import type { User } from "../domain/user";
import { ResetPassword, SetUserActive } from "./manage-clients";
import type { PasswordHasher, UserRepository } from "./ports";
import { NO_PROFILE } from "../domain/profile";

const base = { phone: null, ...NO_PROFILE, timezone: "Asia/Kolkata", isActive: true, createdAt: new Date(0) };
const admin: User = { ...base, id: "a", name: "Admin", email: "admin@example.com", role: "ADMIN" };
const client: User = { ...base, id: "c", name: "Client", email: "client@example.com", role: "USER" };

function fakeUsers() {
  const people = new Map([admin, client].map((u) => [u.id, { ...u }]));
  const users = {
    findById: async (id: string) => people.get(id) ?? null,
    setActive: async (id: string, isActive: boolean) => void (people.get(id)!.isActive = isActive),
    updatePassword: async () => undefined,
  } as unknown as UserRepository;
  return { users, people };
}

const hasher: PasswordHasher = { hash: async (p) => `h:${p}`, verify: async () => true };

describe("client account administration", () => {
  it("lets the admin suspend and reactivate a client", async () => {
    const { users, people } = fakeUsers();
    await new SetUserActive(users).execute({ actorId: admin.id, userId: client.id, isActive: false });
    assert.equal(people.get(client.id)!.isActive, false);
    await new SetUserActive(users).execute({ actorId: admin.id, userId: client.id, isActive: true });
    assert.equal(people.get(client.id)!.isActive, true);
  });

  it("never touches the admin account, so the admin can't lock themselves out", async () => {
    const { users } = fakeUsers();
    await assert.rejects(new SetUserActive(users).execute({ actorId: admin.id, userId: admin.id, isActive: false }), ForbiddenError);
    await assert.rejects(new ResetPassword(users, hasher).execute({ actorId: admin.id, userId: admin.id, password: "x".repeat(8) }), ForbiddenError);
    // Even if some other caller targeted it.
    await assert.rejects(new SetUserActive(users).execute({ actorId: "someone", userId: admin.id, isActive: false }), ForbiddenError);
  });
});
