CREATE TYPE "EnrichmentStatus" AS ENUM ('DISABLED', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

ALTER TABLE "articles"
ADD COLUMN "enrichment_status" "EnrichmentStatus" NOT NULL DEFAULT 'DISABLED',
ADD COLUMN "enrichment_summary" TEXT,
ADD COLUMN "enrichment_category" TEXT,
ADD COLUMN "enrichment_confidence" DOUBLE PRECISION,
ADD COLUMN "enrichment_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "enrichment_error" TEXT,
ADD COLUMN "enrichment_next_attempt_at" TIMESTAMPTZ(3),
ADD COLUMN "enriched_at" TIMESTAMPTZ(3);

CREATE INDEX "articles_enrichment_status_enrichment_next_attempt_at_idx"
ON "articles"("enrichment_status", "enrichment_next_attempt_at");
