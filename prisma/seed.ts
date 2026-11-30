/**
 * Creates the one admin account (who is also the only mentor) if there isn't
 * one yet, from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_ADMIN_NAME.
 * Safe to re-run: an existing admin is left untouched. The practice row
 * (prices, hours) is created by the migration and edited in Admin → Prices & hours.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL! }),
});

async function main() {
  const existing = await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { email: true } });
  if (existing) {
    console.log(`· admin already exists (${existing.email}); nothing to do`);
    return;
  }

  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? "";
  const name = process.env.SEED_ADMIN_NAME?.trim() || "Admin";
  if (!email || password.length < 8) {
    throw new Error("Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (8+ characters) in .env to create the admin account.");
  }

  const taken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (taken) throw new Error(`${email} already belongs to a client account. Use a different SEED_ADMIN_EMAIL.`);

  await prisma.user.create({
    data: { email, name, role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`✓ admin account created for ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
