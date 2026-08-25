import { z } from 'zod';

const safeSelector = z
  .string()
  .min(1)
  .max(300)
  .refine((value) => !/[{};]|javascript:/iu.test(value));
const structuralElementSchema = z
  .object({
    tag: z.string().regex(/^[a-z][a-z0-9-]*$/u),
    id: z.string().max(100).optional(),
    classes: z.array(z.string().max(100)).max(5),
    role: z.string().max(50).optional(),
    textLength: z.number().int().min(0).max(500_000),
  })
  .strict();
export const websiteAnalysisRequestSchema = z
  .object({
    consent: z.literal(true),
    domain: z.string().min(1).max(253).toLowerCase(),
    sampleUrls: z.array(z.url()).min(1).max(3),
    snapshots: z
      .array(
        z
          .object({
            url: z.url(),
            elements: z.array(structuralElementSchema).max(200),
          })
          .strict(),
      )
      .min(1)
      .max(3),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.snapshots.length !== value.sampleUrls.length)
      context.addIssue({ code: 'custom', message: 'SNAPSHOT_COUNT_MISMATCH' });
    for (const url of [...value.sampleUrls, ...value.snapshots.map((item) => item.url)]) {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' || parsed.hostname !== value.domain)
        context.addIssue({ code: 'custom', message: 'SAMPLE_DOMAIN_MISMATCH' });
    }
  });

export const websiteExtractionProposalSchema = z
  .object({
    domain: z.string().min(1).max(253).toLowerCase(),
    urlPatterns: z.array(z.url()).min(1).max(10),
    selectors: z.object({ title: safeSelector, content: safeSelector }).strict(),
    strategy: z.literal('CONFIGURED_SELECTORS'),
    confidence: z.number().min(0).max(1),
    warnings: z.array(z.string().max(300)).max(10),
  })
  .strict();

export type WebsiteAnalysisRequest = z.infer<typeof websiteAnalysisRequestSchema>;
export type WebsiteExtractionProposal = z.infer<typeof websiteExtractionProposalSchema>;
