import { z } from 'zod';
import type { EnrichmentResult } from './ai-provider.js';

const sentenceCount = (value: string) => value.split(/[.!?]+(?:\s|$)/).filter(Boolean).length;

export function parseEnrichmentOutput(raw: string, categories: string[]): EnrichmentResult {
  const schema = z.object({
    summary: z
      .string()
      .min(1)
      .refine((value) => {
        const count = sentenceCount(value);
        return count >= 3 && count <= 5;
      }),
    category: z.enum(categories as [string, ...string[]]),
    confidence: z.number().min(0).max(1),
  });
  try {
    return schema.parse(JSON.parse(raw));
  } catch {
    throw new Error('INVALID_ENRICHMENT_OUTPUT');
  }
}
