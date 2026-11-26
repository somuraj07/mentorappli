import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// The CLI (migrate, studio, seed) talks to Postgres over the session-mode
// connection. The app runtime uses the pooled DATABASE_URL instead; see
// src/core/db/prisma.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
