-- Indexes for the queries the app actually runs, so lists and searches stop
-- reading every row. Trigram (pg_trgm) GIN indexes serve ILIKE '%term%'.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Users: role-filtered list sorted by newest; name/email search.
DROP INDEX IF EXISTS "users_role_idx";
CREATE INDEX "users_role_created_at_idx" ON "users"("role", "created_at");
CREATE INDEX "users_name_trgm_idx" ON "users" USING GIN ("name" gin_trgm_ops);
CREATE INDEX "users_email_trgm_idx" ON "users" USING GIN ("email" gin_trgm_ops);

-- Mentors: name search.
CREATE INDEX "consultants_name_trgm_idx" ON "consultants" USING GIN ("name" gin_trgm_ops);

-- Appointments: unfiltered lists sorted by last change (all / one mentor); topic search.
CREATE INDEX "appointments_updated_at_idx" ON "appointments"("updated_at");
CREATE INDEX "appointments_consultant_id_updated_at_idx" ON "appointments"("consultant_id", "updated_at");
CREATE INDEX "appointments_topic_trgm_idx" ON "appointments" USING GIN ("topic" gin_trgm_ops);

-- Chat: per-staff message counts, and SET NULL when a user is deleted.
CREATE INDEX "chat_messages_sender_id_idx" ON "chat_messages"("sender_id");

-- Payments: unfiltered list newest first; FK lookups from consultants.
CREATE INDEX "payments_created_at_idx" ON "payments"("created_at");
CREATE INDEX "payments_consultant_id_idx" ON "payments"("consultant_id");
