-- Two roles only: CLIENT (USER) and one ADMIN, who is also the only mentor.
--
--   * Role enum: USER | ADMIN. The oldest super admin (or, failing that, the
--     oldest admin) stays as THE admin. Every other admin, super admin and
--     mentor login becomes a suspended USER, so nobody else keeps staff access.
--   * Mentor profiles collapse into one "practice" row holding what the admin
--     sells: chat/call rate, timezone, weekly hours, accepting bookings. Past
--     appointments and payments are re-pointed to it. Profile fields (name,
--     slug, headline, bio, expertise, languages, experience, photo, login) go.

-- ── Users ──────────────────────────────────────────────────────────────────

WITH keeper AS (
  SELECT "id" FROM "users"
  WHERE "role" IN ('SUPER_ADMIN', 'ADMIN') AND "deleted_at" IS NULL
  ORDER BY ("role" = 'SUPER_ADMIN') DESC, "is_active" DESC, "created_at" ASC
  LIMIT 1
)
UPDATE "users" SET "role" = 'USER', "is_active" = false
WHERE "role" IN ('SUPER_ADMIN', 'ADMIN', 'MENTOR') AND "id" NOT IN (SELECT "id" FROM keeper);

UPDATE "users" SET "role" = 'ADMIN', "is_active" = true WHERE "role" IN ('SUPER_ADMIN', 'ADMIN');

-- Postgres can't drop enum values: swap in a new type.
ALTER TYPE "Role" RENAME TO "Role_old";
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role" USING ("role"::text::"Role");
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'USER';
DROP TYPE "Role_old";

-- Staff logins are no longer issued by anyone.
ALTER TABLE "users" DROP COLUMN "created_by_id";

-- At most one admin account, enforced by the database.
ALTER TABLE "users"
  ADD CONSTRAINT "users_single_admin" EXCLUDE USING btree ("role" WITH =) WHERE ("role" = 'ADMIN');

-- ── Mentor profiles → one practice ─────────────────────────────────────────

-- Merging calendars must not create a double booking. Stop with a clear
-- message instead of an exclusion-constraint error if it would.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "appointments" a
    JOIN "appointments" b ON a."id" < b."id" AND a."consultant_id" <> b."consultant_id"
    WHERE a."status" = 'CONFIRMED' AND b."status" = 'CONFIRMED'
      AND tstzrange(a."scheduled_start", a."scheduled_end", '[)') && tstzrange(b."scheduled_start", b."scheduled_end", '[)')
  ) THEN
    RAISE EXCEPTION 'Two confirmed sessions with different mentors overlap in time. Reschedule or cancel one, then run the migration again.';
  END IF;
END $$;

DO $$
DECLARE keep TEXT;
BEGIN
  SELECT c."id" INTO keep
  FROM "consultants" c
  ORDER BY c."is_active" DESC,
           EXISTS (SELECT 1 FROM "availability_rules" r WHERE r."consultant_id" = c."id") DESC,
           c."created_at" ASC
  LIMIT 1;

  IF keep IS NOT NULL THEN
    UPDATE "appointments" SET "consultant_id" = keep WHERE "consultant_id" <> keep;
    UPDATE "payments"     SET "consultant_id" = keep WHERE "consultant_id" <> keep;
    DELETE FROM "consultants" WHERE "id" <> keep; -- their hours cascade away
  END IF;
END $$;

-- Dropping the columns also drops their indexes (slug, user_id, name trigram) and the login FK.
ALTER TABLE "consultants"
  DROP COLUMN "slug",
  DROP COLUMN "name",
  DROP COLUMN "headline",
  DROP COLUMN "bio",
  DROP COLUMN "expertise",
  DROP COLUMN "languages",
  DROP COLUMN "years_experience",
  DROP COLUMN "avatar_url",
  DROP COLUMN "user_id";

-- Fresh databases get the practice row here; it starts closed with no prices
-- until the admin fills in Settings.
INSERT INTO "consultants" ("id", "chat_rate", "call_rate", "timezone", "is_active", "updated_at")
SELECT 'practice', 0, 0, 'Asia/Kolkata', false, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "consultants");

-- Exactly one practice row, ever.
ALTER TABLE "consultants"
  ADD CONSTRAINT "consultants_singleton" EXCLUDE USING btree ((true) WITH =);
