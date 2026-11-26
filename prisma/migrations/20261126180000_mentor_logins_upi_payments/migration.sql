-- Mentor logins (super admin issues them, mentor activates their profile)
-- and UPI payments confirmed by the backend before a request is created.

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'MENTOR' BEFORE 'ADMIN';

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PAID', 'UNDERPAID', 'EXPIRED', 'FAILED');
CREATE TYPE "RefundStatus" AS ENUM ('NONE', 'REQUIRED', 'REFUNDED');

-- Consultants: the login that runs the profile.
ALTER TABLE "consultants" ADD COLUMN "user_id" TEXT;
CREATE UNIQUE INDEX "consultants_user_id_key" ON "consultants"("user_id");
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Payments
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "consultant_id" TEXT NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amount_minor" INTEGER NOT NULL,
    "pay_amount_minor" INTEGER,
    "paid_amount_minor" INTEGER,
    "provider_payment_id" TEXT,
    "upi_ref" TEXT,
    "upi_link" TEXT,
    "qr_svg" TEXT,
    "utr" TEXT,
    "bank" TEXT,
    "payer" TEXT,
    "booking" JSONB NOT NULL,
    "expires_at" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "failure_reason" TEXT,
    "fulfilment_error" TEXT,
    "refund_status" "RefundStatus" NOT NULL DEFAULT 'NONE',
    "refund_note" TEXT,
    "last_checked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "payments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "payments_amount_positive" CHECK ("amount_minor" >= 100),
    -- A payment is only PAID with a recorded amount that covers the price.
    CONSTRAINT "payments_paid_consistent" CHECK (
      "status" <> 'PAID' OR ("paid_amount_minor" IS NOT NULL AND "paid_amount_minor" >= "amount_minor" AND "paid_at" IS NOT NULL)
    )
);
CREATE UNIQUE INDEX "payments_provider_payment_id_key" ON "payments"("provider_payment_id");
CREATE UNIQUE INDEX "payments_utr_key" ON "payments"("utr");
CREATE INDEX "payments_status_created_at_idx" ON "payments"("status", "created_at");
CREATE INDEX "payments_user_id_created_at_idx" ON "payments"("user_id", "created_at");
CREATE INDEX "payments_refund_status_idx" ON "payments"("refund_status");
ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_consultant_id_fkey" FOREIGN KEY ("consultant_id") REFERENCES "consultants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "payment_events" (
    "id" TEXT NOT NULL,
    "payment_id" TEXT,
    "source" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "signature_valid" BOOLEAN,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "payment_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "payment_events_payment_id_created_at_idx" ON "payment_events"("payment_id", "created_at");
CREATE INDEX "payment_events_created_at_idx" ON "payment_events"("created_at");
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Appointments: the payment that created them (one appointment per payment).
ALTER TABLE "appointments" ADD COLUMN "payment_id" TEXT;
CREATE UNIQUE INDEX "appointments_payment_id_key" ON "appointments"("payment_id");
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Same rule as the other tables: closed to Supabase's REST/GraphQL API.
ALTER TABLE "payments"       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payment_events" ENABLE ROW LEVEL SECURITY;
