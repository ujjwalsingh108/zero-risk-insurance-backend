-- CreateEnum
CREATE TYPE "IntermediaryType" AS ENUM ('BROKER', 'AGENT');

-- CreateEnum
CREATE TYPE "IntermediaryStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_APPROVAL');

-- CreateEnum
CREATE TYPE "InsuranceBusinessClass" AS ENUM ('MOTOR', 'FIRE', 'ENGINEERING', 'MARINE', 'HEALTH', 'TRAVEL', 'PROPERTY', 'COMMERCIAL');

-- CreateEnum
CREATE TYPE "TransferScope" AS ENUM ('POLICY_ONLY', 'CLIENT_AND_POLICY');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Resource" ADD VALUE 'INTERMEDIARIES';
ALTER TYPE "Resource" ADD VALUE 'COMMISSIONS';
ALTER TYPE "Resource" ADD VALUE 'PORTFOLIO_TRANSFERS';
ALTER TYPE "Resource" ADD VALUE 'REPORTS';

-- AlterTable
ALTER TABLE "policies" ADD COLUMN     "intermediary_id" TEXT;

-- CreateTable
CREATE TABLE "intermediaries" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" "IntermediaryType" NOT NULL,
    "status" "IntermediaryStatus" NOT NULL DEFAULT 'PENDING_APPROVAL',
    "legal_name" TEXT NOT NULL,
    "display_name" TEXT,
    "fsc_number" TEXT,
    "registration_number" TEXT,
    "tax_id" TEXT,
    "contact_email" TEXT,
    "contact_phone" TEXT,
    "region" TEXT,
    "address_line_1" TEXT,
    "address_line_2" TEXT,
    "city" TEXT,
    "country" TEXT,
    "user_id" TEXT,
    "created_by_id" TEXT,
    "metadata" JSONB,
    "activated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "intermediaries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intermediary_license_documents" (
    "id" TEXT NOT NULL,
    "intermediary_id" TEXT NOT NULL,
    "document_name" TEXT NOT NULL,
    "document_type" TEXT NOT NULL,
    "file_url" TEXT NOT NULL,
    "issue_date" DATE,
    "expiry_date" DATE,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "uploaded_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intermediary_license_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intermediary_commission_rates" (
    "id" TEXT NOT NULL,
    "intermediary_id" TEXT NOT NULL,
    "business_class" "InsuranceBusinessClass" NOT NULL,
    "commission_percent" DECIMAL(6,4) NOT NULL,
    "effective_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "deactivated_at" TIMESTAMP(3),
    "deactivated_reason" TEXT,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intermediary_commission_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intermediary_portfolio_transfers" (
    "id" TEXT NOT NULL,
    "source_intermediary_id" TEXT NOT NULL,
    "target_intermediary_id" TEXT NOT NULL,
    "transfer_scope" "TransferScope" NOT NULL DEFAULT 'POLICY_ONLY',
    "notes" TEXT,
    "requested_by_id" TEXT,
    "executed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intermediary_portfolio_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intermediary_portfolio_transfer_items" (
    "id" TEXT NOT NULL,
    "transfer_id" TEXT NOT NULL,
    "policy_id" TEXT NOT NULL,
    "client_ref" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intermediary_portfolio_transfer_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "intermediaries_code_key" ON "intermediaries"("code");

-- CreateIndex
CREATE UNIQUE INDEX "intermediaries_user_id_key" ON "intermediaries"("user_id");

-- CreateIndex
CREATE INDEX "intermediaries_type_idx" ON "intermediaries"("type");

-- CreateIndex
CREATE INDEX "intermediaries_status_idx" ON "intermediaries"("status");

-- CreateIndex
CREATE INDEX "intermediaries_region_idx" ON "intermediaries"("region");

-- CreateIndex
CREATE INDEX "intermediary_license_documents_intermediary_id_idx" ON "intermediary_license_documents"("intermediary_id");

-- CreateIndex
CREATE INDEX "intermediary_license_documents_expiry_date_idx" ON "intermediary_license_documents"("expiry_date");

-- CreateIndex
CREATE INDEX "intermediary_commission_rates_intermediary_id_business_clas_idx" ON "intermediary_commission_rates"("intermediary_id", "business_class", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "intermediary_commission_rates_intermediary_id_business_clas_key" ON "intermediary_commission_rates"("intermediary_id", "business_class", "effective_date");

-- CreateIndex
CREATE INDEX "intermediary_portfolio_transfers_source_intermediary_id_idx" ON "intermediary_portfolio_transfers"("source_intermediary_id");

-- CreateIndex
CREATE INDEX "intermediary_portfolio_transfers_target_intermediary_id_idx" ON "intermediary_portfolio_transfers"("target_intermediary_id");

-- CreateIndex
CREATE INDEX "intermediary_portfolio_transfers_executed_at_idx" ON "intermediary_portfolio_transfers"("executed_at");

-- CreateIndex
CREATE INDEX "intermediary_portfolio_transfer_items_transfer_id_idx" ON "intermediary_portfolio_transfer_items"("transfer_id");

-- CreateIndex
CREATE INDEX "intermediary_portfolio_transfer_items_policy_id_idx" ON "intermediary_portfolio_transfer_items"("policy_id");

-- CreateIndex
CREATE INDEX "policies_intermediary_id_idx" ON "policies"("intermediary_id");

-- AddForeignKey
ALTER TABLE "policies" ADD CONSTRAINT "policies_intermediary_id_fkey" FOREIGN KEY ("intermediary_id") REFERENCES "intermediaries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediaries" ADD CONSTRAINT "intermediaries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediaries" ADD CONSTRAINT "intermediaries_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_license_documents" ADD CONSTRAINT "intermediary_license_documents_intermediary_id_fkey" FOREIGN KEY ("intermediary_id") REFERENCES "intermediaries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_license_documents" ADD CONSTRAINT "intermediary_license_documents_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_commission_rates" ADD CONSTRAINT "intermediary_commission_rates_intermediary_id_fkey" FOREIGN KEY ("intermediary_id") REFERENCES "intermediaries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_commission_rates" ADD CONSTRAINT "intermediary_commission_rates_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_portfolio_transfers" ADD CONSTRAINT "intermediary_portfolio_transfers_source_intermediary_id_fkey" FOREIGN KEY ("source_intermediary_id") REFERENCES "intermediaries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_portfolio_transfers" ADD CONSTRAINT "intermediary_portfolio_transfers_target_intermediary_id_fkey" FOREIGN KEY ("target_intermediary_id") REFERENCES "intermediaries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_portfolio_transfers" ADD CONSTRAINT "intermediary_portfolio_transfers_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_portfolio_transfer_items" ADD CONSTRAINT "intermediary_portfolio_transfer_items_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "intermediary_portfolio_transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intermediary_portfolio_transfer_items" ADD CONSTRAINT "intermediary_portfolio_transfer_items_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "policies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

