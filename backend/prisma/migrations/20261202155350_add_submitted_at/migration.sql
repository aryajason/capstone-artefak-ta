-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "submittedAt" TIMESTAMP(3);

-- Backfill: submission yang sudah pernah dikirim mendapat waktu submit pertamanya dari audit log.
UPDATE "Submission" s
SET "submittedAt" = (
  SELECT MIN(a."createdAt") FROM "AuditLog" a
  WHERE a."submissionId" = s."id" AND a."action" = 'STATUS_CHANGE' AND a."newStatus" = 'SUBMITTED'
)
WHERE s."status" <> 'DRAFT';

-- Kalau audit log-nya tidak ada, pakai createdAt supaya tidak ada submission di antrean tanpa waktu submit.
UPDATE "Submission" SET "submittedAt" = "createdAt" WHERE "status" <> 'DRAFT' AND "submittedAt" IS NULL;
