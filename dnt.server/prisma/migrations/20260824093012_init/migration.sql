-- CreateEnum
CREATE TYPE "ReadingEventType" AS ENUM ('PAGE_ENTER', 'PAGE_ACTIVE', 'PAGE_INACTIVE', 'PAGE_LEAVE');

-- CreateEnum
CREATE TYPE "ReadingSessionStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'CLOSED', 'TIMED_OUT');

-- CreateTable
CREATE TABLE "installations" (
    "id" UUID NOT NULL,
    "extensionVersion" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "installations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articles" (
    "id" UUID NOT NULL,
    "canonical_url" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "content_hash" TEXT,
    "word_count" INTEGER,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_seen_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reading_sessions" (
    "id" UUID NOT NULL,
    "installation_id" UUID NOT NULL,
    "article_id" UUID NOT NULL,
    "tab_id" INTEGER NOT NULL,
    "window_id" INTEGER,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "last_activity_at" TIMESTAMPTZ(3) NOT NULL,
    "ended_at" TIMESTAMPTZ(3),
    "active_started_at" TIMESTAMPTZ(3),
    "active_duration_ms" BIGINT NOT NULL DEFAULT 0,
    "status" "ReadingSessionStatus" NOT NULL DEFAULT 'INACTIVE',
    "close_reason" TEXT,
    "last_sequence" INTEGER NOT NULL DEFAULT -1,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "reading_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reading_events" (
    "id" BIGSERIAL NOT NULL,
    "event_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "installation_id" UUID NOT NULL,
    "article_id" UUID NOT NULL,
    "event_type" "ReadingEventType" NOT NULL,
    "sequence" INTEGER NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "page_visible" BOOLEAN NOT NULL,
    "window_focused" BOOLEAN NOT NULL,
    "idle_for_ms" INTEGER,
    "interaction_type" TEXT,
    "metadata" JSONB,

    CONSTRAINT "reading_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "articles_canonical_url_key" ON "articles"("canonical_url");

-- CreateIndex
CREATE INDEX "articles_domain_first_seen_at_idx" ON "articles"("domain", "first_seen_at" DESC);

-- CreateIndex
CREATE INDEX "reading_sessions_installation_id_started_at_idx" ON "reading_sessions"("installation_id", "started_at" DESC);

-- CreateIndex
CREATE INDEX "reading_sessions_article_id_idx" ON "reading_sessions"("article_id");

-- CreateIndex
CREATE INDEX "reading_sessions_status_last_activity_at_idx" ON "reading_sessions"("status", "last_activity_at");

-- CreateIndex
CREATE UNIQUE INDEX "reading_events_event_id_key" ON "reading_events"("event_id");

-- CreateIndex
CREATE INDEX "reading_events_installation_id_received_at_idx" ON "reading_events"("installation_id", "received_at" DESC);

-- CreateIndex
CREATE INDEX "reading_events_article_id_idx" ON "reading_events"("article_id");

-- CreateIndex
CREATE UNIQUE INDEX "reading_events_session_id_sequence_key" ON "reading_events"("session_id", "sequence");

-- AddForeignKey
ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_installation_id_fkey" FOREIGN KEY ("installation_id") REFERENCES "installations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_events" ADD CONSTRAINT "reading_events_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "reading_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_events" ADD CONSTRAINT "reading_events_installation_id_fkey" FOREIGN KEY ("installation_id") REFERENCES "installations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_events" ADD CONSTRAINT "reading_events_article_id_fkey" FOREIGN KEY ("article_id") REFERENCES "articles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
