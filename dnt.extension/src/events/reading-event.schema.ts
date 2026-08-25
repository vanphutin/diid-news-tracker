import { z } from 'zod';

const uuid = z.string().uuid();

export const readingEventSchema = z.object({
  schemaVersion: z.literal(1),
  eventId: uuid,
  sessionId: uuid,
  installationId: uuid,
  sequence: z.number().int().nonnegative(),
  eventType: z.enum(['PAGE_ENTER', 'PAGE_ACTIVE', 'PAGE_INACTIVE', 'PAGE_LEAVE']),
  occurredAt: z.iso.datetime(),
  page: z.object({
    url: z.url(),
    canonicalUrl: z.url(),
    domain: z.string().min(1).max(253),
    title: z.string().min(1).max(1000),
  }),
  browser: z.object({
    tabId: z.number().int(),
    windowId: z.number().int().optional(),
    pageVisible: z.boolean(),
    windowFocused: z.boolean(),
  }),
  activity: z
    .object({ interactionType: z.string().max(50), idleForMs: z.number().int().nonnegative() })
    .optional(),
  article: z
    .object({ content: z.string().min(1).max(500_000), wordCount: z.number().int().nonnegative() })
    .optional(),
  reason: z.string().max(100).optional(),
});

export type ReadingEvent = z.infer<typeof readingEventSchema>;
export type PageIdentity = ReadingEvent['page'];
