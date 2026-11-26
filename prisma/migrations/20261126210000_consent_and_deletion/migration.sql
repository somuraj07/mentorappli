-- Record consent to the terms / privacy policy (and the 18+ confirmation) at
-- sign-up, and mark self-deleted accounts.
ALTER TABLE "users"
  ADD COLUMN "terms_accepted_at" TIMESTAMPTZ(3),
  ADD COLUMN "terms_version" TEXT,
  ADD COLUMN "deleted_at" TIMESTAMPTZ(3);
