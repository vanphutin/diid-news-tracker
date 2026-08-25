import { z } from 'zod';

const page = z.object({
  url: z.url(),
  canonicalUrl: z.url(),
  domain: z.string().min(1).max(253),
  title: z.string().min(1).max(1000),
});
const contentSignal = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('DOCUMENT_OPENED'),
    at: z.number(),
    page,
    article: z
      .object({ content: z.string().max(500_000), wordCount: z.number().int().nonnegative() })
      .optional(),
    reason: z.string().max(100).optional(),
    visible: z.boolean(),
    windowFocused: z.boolean(),
  }),
  z.object({ type: z.literal('VISIBILITY_CHANGED'), at: z.number(), visible: z.boolean() }),
  z.object({ type: z.literal('INTERACTION'), at: z.number(), interactionType: z.string().max(50) }),
  z.object({ type: z.literal('HEARTBEAT'), at: z.number() }),
  z.object({ type: z.literal('DOCUMENT_LEFT'), at: z.number(), reason: z.string().max(100) }),
]);
export const runtimeMessageSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('TRACKING_SIGNAL'), signal: contentSignal }),
  z.object({ kind: z.literal('GET_DIAGNOSTICS') }),
]);
