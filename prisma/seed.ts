/**
 * Does not insert people or mentors.
 * Accounts and mentor profiles live in the database and are edited in the app.
 * The only side effect is ensuring the public photo bucket exists on Supabase.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL! }),
});

async function main() {
  console.log("No accounts or mentors are seeded. Edit them in the app.");

  try {
    await prisma.$executeRawUnsafe(`
      insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('mentor-photos', 'mentor-photos', true, 3145728, array['image/jpeg','image/png','image/webp'])
      on conflict (id) do nothing`);
    console.log("✓ storage bucket mentor-photos");
  } catch {
    console.log("· skipped storage bucket (not a Supabase database?)");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
