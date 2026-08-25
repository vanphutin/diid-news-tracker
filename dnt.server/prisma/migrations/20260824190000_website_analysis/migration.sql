CREATE TYPE "WebsiteAnalysisStatus" AS ENUM ('COMPLETED', 'FAILED');

CREATE TABLE "website_analyses" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "domain" TEXT NOT NULL,
  "sample_urls" TEXT[] NOT NULL,
  "status" "WebsiteAnalysisStatus" NOT NULL,
  "proposal" JSONB,
  "model" TEXT,
  "prompt_version" TEXT NOT NULL,
  "confidence" DOUBLE PRECISION,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "error" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMPTZ(3),
  CONSTRAINT "website_analyses_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "website_analyses_domain_created_at_idx"
ON "website_analyses"("domain", "created_at" DESC);
