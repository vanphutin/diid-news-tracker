import { z } from 'zod';

const safeSelector = z
  .string()
  .min(1)
  .max(300)
  .refine((value) => !/[{};]|javascript:/iu.test(value), 'Unsafe selector');
export const websiteDraftSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/u),
  kind: z.enum(['BUILT_IN', 'USER_DEFINED']),
  name: z.string().min(1).max(100),
  domain: z
    .string()
    .min(1)
    .max(253)
    .transform((value) => value.toLowerCase()),
  sampleUrls: z.array(z.url()).min(1).max(3),
  urlPatterns: z.array(z.string().min(1).max(500)).min(1).max(10),
  selectors: z.object({ title: safeSelector, content: safeSelector }),
});
export const websiteConfigSchema = websiteDraftSchema.extend({
  enabled: z.boolean(),
  confidence: z.number().min(0).max(1),
  previews: z.array(
    z.object({
      sampleUrl: z.url(),
      title: z.string(),
      contentSample: z.string(),
      wordCount: z.number().int().nonnegative(),
      confidence: z.number().min(0).max(1),
      articleLikelihood: z.number().min(0).max(1).optional(),
      articleSignals: z.array(z.string().max(80)).max(10).optional(),
    }),
  ),
});
export type WebsiteDraft = z.infer<typeof websiteDraftSchema>;
export type WebsiteConfig = z.infer<typeof websiteConfigSchema>;
export type WebsitePreview = WebsiteConfig['previews'][number];
export type TestedWebsiteConfig = WebsiteDraft & {
  status: 'READY_FOR_PREVIEW' | 'TEST_FAILED';
  confidence: number;
  previews: WebsitePreview[];
};
