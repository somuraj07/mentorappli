-- Client profile: basic details the client can fill in and edit, so the mentor
-- has context. Every column is optional. Religion is sensitive personal data:
-- only the admin sees it, and account deletion clears all of these.
ALTER TABLE "users"
  ADD COLUMN "date_of_birth" DATE,
  ADD COLUMN "gender" TEXT,
  ADD COLUMN "religion" TEXT,
  ADD COLUMN "profession" TEXT,
  ADD COLUMN "address_line" TEXT,
  ADD COLUMN "city" TEXT,
  ADD COLUMN "state" TEXT,
  ADD COLUMN "postal_code" TEXT,
  ADD COLUMN "country" TEXT;
