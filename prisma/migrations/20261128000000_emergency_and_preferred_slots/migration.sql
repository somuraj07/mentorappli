-- Two kinds of booking:
--   * STANDARD: the client offers up to three times; the admin confirms one.
--   * EMERGENCY: the client wants to talk now, at a higher per-minute rate.

CREATE TYPE "BookingKind" AS ENUM ('STANDARD', 'EMERGENCY');

ALTER TABLE "appointments"
  ADD COLUMN "kind" "BookingKind" NOT NULL DEFAULT 'STANDARD',
  ADD COLUMN "preferred_starts" TIMESTAMPTZ(3)[] NOT NULL DEFAULT ARRAY[]::TIMESTAMPTZ(3)[];

-- Existing requests offered exactly one time.
UPDATE "appointments" SET "preferred_starts" = ARRAY["requested_start"];

CREATE INDEX "appointments_kind_status_idx" ON "appointments"("kind", "status");

-- Emergency rates start at 1.5x the normal rates; the admin can change them.
ALTER TABLE "consultants"
  ADD COLUMN "emergency_chat_rate" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "emergency_call_rate" INTEGER NOT NULL DEFAULT 0;

UPDATE "consultants"
SET "emergency_chat_rate" = CEIL("chat_rate" * 1.5),
    "emergency_call_rate" = CEIL("call_rate" * 1.5);
