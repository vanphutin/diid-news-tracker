import { z } from 'zod';
export const articleSchema = z.object({
  id: z.string(),
  canonicalUrl: z.url(),
  domain: z.string(),
  title: z.string(),
  content: z.string().nullable().optional(),
  wordCount: z.number().nullable().optional(),
  enrichmentStatus: z.enum(['DISABLED', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']),
  enrichmentSummary: z.string().nullable(),
  enrichmentCategory: z.string().nullable(),
  enrichmentConfidence: z.number().min(0).max(1).nullable(),
  firstSeenAt: z.string(),
  lastSeenAt: z.string(),
});
export const sessionSchema = z.object({
  id: z.string(),
  installationId: z.string(),
  tabId: z.number().optional(),
  windowId: z.number().nullable().optional(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  lastActivityAt: z.string().optional(),
  closeReason: z.string().nullable().optional(),
  activeDurationMs: z.number(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'CLOSED', 'TIMED_OUT']),
  lastSequence: z.number(),
  article: articleSchema,
});
export const sessionPageSchema = z.object({
  items: z.array(sessionSchema),
  nextCursor: z.string().nullable(),
});
export const articlePageSchema = z.object({
  items: z.array(articleSchema),
  nextCursor: z.string().nullable(),
});
export const sessionDetailSchema = sessionSchema.extend({
  events: z.array(
    z
      .object({
        id: z.string(),
        eventType: z.string(),
        sequence: z.number(),
        occurredAt: z.string(),
        receivedAt: z.string().optional(),
        pageVisible: z.boolean().optional(),
        windowFocused: z.boolean().optional(),
        idleForMs: z.number().nullable().optional(),
        interactionType: z.string().nullable().optional(),
        metadata: z.object({ reason: z.string().optional() }).nullable().optional(),
      })
      .passthrough(),
  ),
});
export const analyticsSchema = z.object({
  totalSessions: z.number(),
  totalArticles: z.number(),
  activeSessions: z.number(),
  totalActiveDurationMs: z.number(),
  domains: z.array(z.object({ domain: z.string(), activeDurationMs: z.number() })),
});
export const articleDetailSchema = articleSchema.extend({
  sessionCount: z.number(),
  totalActiveDurationMs: z.number(),
  sessions: z.array(
    z.object({
      id: z.string(),
      installationId: z.string(),
      status: z.enum(['ACTIVE', 'INACTIVE', 'CLOSED', 'TIMED_OUT']),
      startedAt: z.string(),
      endedAt: z.string().nullable(),
      activeDurationMs: z.number(),
    }),
  ),
});
export const installationsSchema = z.array(
  z.object({
    id: z.string(),
    lastSeenAt: z.string(),
    sessionCount: z.number(),
    activeDurationMs: z.number(),
  }),
);
export type Session = z.infer<typeof sessionSchema>;
export type Article = z.infer<typeof articleSchema>;
