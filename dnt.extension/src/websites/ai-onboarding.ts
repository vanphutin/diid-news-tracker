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
export const structuralSnapshotSchema = z
  .object({ url: z.url(), elements: z.array(structuralElementSchema).max(200) })
  .strict();
export const websiteAnalysisResponseSchema = z
  .object({
    analysisId: z.string(),
    status: z.literal('COMPLETED'),
    proposal: z
      .object({
        domain: z.string().min(1).max(253),
        urlPatterns: z.array(z.string().min(1).max(500)).min(1).max(10),
        selectors: z.object({ title: safeSelector, content: safeSelector }).strict(),
        strategy: z.literal('CONFIGURED_SELECTORS'),
        confidence: z.number().min(0).max(1),
        warnings: z.array(z.string().max(300)).max(10),
      })
      .strict(),
  })
  .strict();
export type StructuralSnapshot = z.infer<typeof structuralSnapshotSchema>;
export type WebsiteAnalysisResponse = z.infer<typeof websiteAnalysisResponseSchema>;

export function sanitizeStructuralSnapshot(url: string, raw: unknown[]): StructuralSnapshot {
  return structuralSnapshotSchema.parse({
    url,
    elements: raw.slice(0, 200).map((item) => {
      const value = item as Record<string, unknown>;
      return {
        tag: value.tag,
        ...(value.id ? { id: value.id } : {}),
        classes: value.classes,
        ...(value.role ? { role: value.role } : {}),
        textLength: value.textLength,
      };
    }),
  });
}

export async function requestWebsiteAnalysis(
  domain: string,
  sampleUrls: string[],
  snapshots: StructuralSnapshot[],
): Promise<WebsiteAnalysisResponse> {
  const response = await fetch('http://localhost:3000/api/website-analysis', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ consent: true, domain, sampleUrls, snapshots }),
  });
  if (!response.ok) throw new Error('WEBSITE_ANALYSIS_FAILED');
  return websiteAnalysisResponseSchema.parse(await response.json());
}
