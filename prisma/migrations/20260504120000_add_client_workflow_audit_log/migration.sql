-- CreateTable
CREATE TABLE "client_workflow_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID NOT NULL,
    "changed_by" TEXT,
    "changed_by_role" "UserRole",
    "action" TEXT NOT NULL,
    "changes" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "client_workflow_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "client_workflow_audit_logs_client_id_idx" ON "client_workflow_audit_logs"("client_id");

-- CreateIndex
CREATE INDEX "client_workflow_audit_logs_changed_by_idx" ON "client_workflow_audit_logs"("changed_by");

-- AddForeignKey
ALTER TABLE "client_workflow_audit_logs" ADD CONSTRAINT "client_workflow_audit_logs_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_workflow_audit_logs" ADD CONSTRAINT "client_workflow_audit_logs_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
