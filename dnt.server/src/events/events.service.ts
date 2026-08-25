import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';
import { projectSession } from './domain/session-projector.js';
import { readingEventSchema, type ReadingEventInput } from './contracts/reading-event.schema.js';
import { RealtimePublisher } from '../realtime/realtime.publisher.js';

export type DeliveryResult = {
  accepted: string[];
  duplicates: string[];
  rejected: { eventId: string; reason: string }[];
};
@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimePublisher,
  ) {}
  async ingest(raw: unknown): Promise<DeliveryResult> {
    const parsed = readingEventSchema.safeParse(raw);
    if (!parsed.success)
      return {
        accepted: [],
        duplicates: [],
        rejected: [{ eventId: this.eventId(raw), reason: 'INVALID_SCHEMA' }],
      };
    try {
      const outcome = await this.persist(parsed.data);
      if (outcome === 'duplicate') {
        return { accepted: [], duplicates: [parsed.data.eventId], rejected: [] };
      }
      this.realtime.publishSessionChanged(parsed.data.installationId, parsed.data.sessionId);
      return { accepted: [parsed.data.eventId], duplicates: [], rejected: [] };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002' &&
        JSON.stringify(error.meta?.target).includes('event_id')
      )
        return { accepted: [], duplicates: [parsed.data.eventId], rejected: [] };
      const reason = error instanceof Error ? error.message : 'INGESTION_FAILED';
      return { accepted: [], duplicates: [], rejected: [{ eventId: parsed.data.eventId, reason }] };
    }
  }
  async ingestBatch(events: unknown[]): Promise<DeliveryResult> {
    const result: DeliveryResult = { accepted: [], duplicates: [], rejected: [] };
    for (const event of events) {
      const next = await this.ingest(event);
      result.accepted.push(...next.accepted);
      result.duplicates.push(...next.duplicates);
      result.rejected.push(...next.rejected);
    }
    return result;
  }
  private eventId(raw: unknown): string {
    return typeof raw === 'object' &&
      raw !== null &&
      'eventId' in raw &&
      typeof raw.eventId === 'string'
      ? raw.eventId
      : 'unknown';
  }
  private async persist(event: ReadingEventInput): Promise<'accepted' | 'duplicate'> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.readingEvent.findUnique({ where: { eventId: event.eventId } });
      if (existing) return 'duplicate';
      await tx.installation.upsert({
        where: { id: event.installationId },
        create: { id: event.installationId },
        update: { lastSeenAt: new Date() },
      });
      const article = await tx.article.upsert({
        where: { canonicalUrl: event.page.canonicalUrl },
        create: {
          canonicalUrl: event.page.canonicalUrl,
          domain: event.page.domain,
          title: event.page.title,
          content: event.article?.content,
          wordCount: event.article?.wordCount,
          enrichmentStatus:
            event.article?.content &&
            process.env.AI_ENRICHMENT_ENABLED === 'true' &&
            Boolean(process.env.OPENAI_API_KEY)
              ? 'PENDING'
              : 'DISABLED',
        },
        update: {
          title: event.page.title,
          content: event.article?.content,
          wordCount: event.article?.wordCount,
          ...(event.article?.content &&
          process.env.AI_ENRICHMENT_ENABLED === 'true' &&
          Boolean(process.env.OPENAI_API_KEY)
            ? { enrichmentStatus: 'PENDING' as const, enrichmentAttempts: 0 }
            : {}),
        },
      });
      let session = await tx.readingSession.findUnique({ where: { id: event.sessionId } });
      if (!session) {
        if (event.eventType !== 'PAGE_ENTER') throw new Error('SESSION_NOT_FOUND');
        session = await tx.readingSession.create({
          data: {
            id: event.sessionId,
            installationId: event.installationId,
            articleId: article.id,
            tabId: event.browser.tabId,
            windowId: event.browser.windowId,
            startedAt: new Date(event.occurredAt),
            lastActivityAt: new Date(event.occurredAt),
            lastSequence: -1,
          },
        });
      }
      const projected = projectSession(session, event);
      await tx.readingEvent.create({
        data: {
          eventId: event.eventId,
          sessionId: event.sessionId,
          installationId: event.installationId,
          articleId: article.id,
          eventType: event.eventType,
          sequence: event.sequence,
          occurredAt: new Date(event.occurredAt),
          pageVisible: event.browser.pageVisible,
          windowFocused: event.browser.windowFocused,
          idleForMs: event.activity?.idleForMs,
          interactionType: event.activity?.interactionType,
          metadata: event.reason ? { reason: event.reason } : undefined,
        },
      });
      await tx.readingSession.update({ where: { id: session.id }, data: projected });
      return 'accepted';
    });
  }
}
