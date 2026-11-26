-- Mentorship marketplace: super admin role, account suspension, per-minute
-- chat/call pricing, session mode, real-time chat and an audit log.

-- CreateEnum
CREATE TYPE "SessionMode" AS ENUM ('CHAT', 'CALL');

-- AlterEnum (the new value can't be used until this transaction commits, so
-- promoting the first super admin is left to the seed script.)
ALTER TYPE "Role" ADD VALUE 'SUPER_ADMIN';

-- Appointments: how the session happens.
ALTER TABLE "appointments" ADD COLUMN "mode" "SessionMode" NOT NULL DEFAULT 'CALL';

-- Consultants: hourly rate → separate per-minute chat and call rates.
-- Existing rows keep their price: call = hourly / 60, chat = 80% of that.
ALTER TABLE "consultants"
  ADD COLUMN "call_rate" INTEGER,
  ADD COLUMN "chat_rate" INTEGER;
UPDATE "consultants"
  SET "call_rate" = ROUND("hourly_rate" / 60.0 / 100) * 100,
      "chat_rate" = ROUND("hourly_rate" * 0.8 / 60.0 / 100) * 100;
ALTER TABLE "consultants"
  ALTER COLUMN "call_rate" SET NOT NULL,
  ALTER COLUMN "chat_rate" SET NOT NULL,
  DROP COLUMN "hourly_rate",
  ADD CONSTRAINT "consultants_rates_non_negative" CHECK ("chat_rate" >= 0 AND "call_rate" >= 0);

-- Users: suspension + who issued staff credentials.
ALTER TABLE "users"
  ADD COLUMN "created_by_id" TEXT,
  ADD COLUMN "is_active" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX "users_role_idx" ON "users"("role");

-- Chat
CREATE TABLE "chat_messages" (
    "id" TEXT NOT NULL,
    "appointment_id" TEXT NOT NULL,
    "sender_id" TEXT,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chat_messages_body_length" CHECK (char_length("body") BETWEEN 1 AND 4000)
);
CREATE INDEX "chat_messages_appointment_id_created_at_idx" ON "chat_messages"("appointment_id", "created_at");
CREATE INDEX "chat_messages_created_at_idx" ON "chat_messages"("created_at");
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_appointment_id_fkey" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Audit log
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "summary" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- A confirmed CALL needs a meeting link; a confirmed CHAT happens in-app.
ALTER TABLE "appointments" DROP CONSTRAINT "appointments_schedule_consistent";
ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_schedule_consistent" CHECK (
    ("status" <> 'CONFIRMED' AND "status" <> 'COMPLETED')
    OR (
      "scheduled_start" IS NOT NULL
      AND "scheduled_end" > "scheduled_start"
      AND ("mode" = 'CHAT' OR "meeting_url" IS NOT NULL)
    )
  );

-- Same rule as the other tables: closed to Supabase's REST/GraphQL API.
ALTER TABLE "chat_messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs"    ENABLE ROW LEVEL SECURITY;
