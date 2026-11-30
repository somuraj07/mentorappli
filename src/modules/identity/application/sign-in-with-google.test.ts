import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { EventBus } from "@/core/events/event-bus";
import type { User } from "../domain/user";
import type { NewUser, UserRepository } from "./ports";
import { SignInWithGoogle } from "./sign-in-with-google";
import { NO_PROFILE } from "../domain/profile";

function setup(existing: User[] = []) {
  const store = [...existing];
  const created: NewUser[] = [];
  const users = {
    findByEmail: async (email: string) => store.find((u) => u.email === email) ?? null,
    create: async (u: NewUser) => {
      created.push(u);
      const user: User = { ...u, id: `u${store.length + 1}`, phone: null, ...NO_PROFILE, isActive: true, createdAt: new Date(0) };
      store.push(user);
      return user;
    },
  } as unknown as UserRepository;
  const events: string[] = [];
  const bus = { publish: async (e: { name: string }[]) => void events.push(...e.map((x) => x.name)) } as unknown as EventBus;
  return { useCase: new SignInWithGoogle(users, bus), created, events };
}

const profile = { email: "Bob@Example.com", emailVerified: true, name: "Bob Rao", timezone: "Europe/London" };

describe("SignInWithGoogle", () => {
  it("creates a password-less client account on first sign-in", async () => {
    const { useCase, created, events } = setup();
    const user = await useCase.execute(profile);
    assert.equal(user?.email, "bob@example.com");
    assert.equal(created[0].passwordHash, null);
    assert.equal(created[0].role, "USER");
    assert.equal(created[0].timezone, "Europe/London");
    assert.deepEqual(events, ["identity.user_registered"]);
  });

  it("signs in an existing account with the same email without creating another", async () => {
    const existing: User = {
      id: "u9", name: "Bob", email: "bob@example.com", role: "ADMIN", phone: null, ...NO_PROFILE,
      timezone: "Asia/Kolkata", isActive: true, createdAt: new Date(0),
    };
    const { useCase, created } = setup([existing]);
    assert.equal((await useCase.execute(profile))?.id, "u9");
    assert.equal(created.length, 0);
  });

  it("refuses unverified Google emails and suspended accounts", async () => {
    assert.equal(await setup().useCase.execute({ ...profile, emailVerified: false }), null);
    const suspended: User = {
      id: "u9", name: "Bob", email: "bob@example.com", role: "USER", phone: null, ...NO_PROFILE,
      timezone: "Asia/Kolkata", isActive: false, createdAt: new Date(0),
    };
    assert.equal(await setup([suspended]).useCase.execute(profile), null);
  });
});
