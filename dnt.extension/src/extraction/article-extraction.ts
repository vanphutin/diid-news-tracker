import { z } from 'zod';

export const articleExtractionResultSchema = z.object({
  status: z.enum(['SUCCESS', 'EXTRACTION_FAILED']),
  url: z.url(),
  canonicalUrl: z.url(),
  domain: z.string().min(1),
  title: z.string().min(1),
  content: z.string(),
  wordCount: z.number().int().nonnegative(),
  extractor: z.object({ name: z.string(), version: z.string(), strategy: z.string() }),
  confidence: z.number().min(0).max(1),
  warnings: z.array(z.string()),
});
export type ArticleExtractionResult = z.infer<typeof articleExtractionResultSchema>;

export interface WebsiteAdapter {
  readonly extractorName: string;
  supports(url: URL): boolean;
  extract(document: Document, url: string): ArticleExtractionResult;
}

export function selectorExtraction(
  document: Document,
  rawUrl: string,
  config: { name: string; domains: string[]; title: string[]; content: string[]; remove: string[] },
): ArticleExtractionResult {
  const url = new URL(rawUrl);
  const structured = extractJsonLd(document, rawUrl, config.name);
  if (structured) return structured;
  const title = firstText(document, config.title) || document.title.trim();
  const configuredSource = firstElement(document, config.content);
  const source = configuredSource ?? firstElement(document, ['article', 'main']);
  const clone = source?.cloneNode(true) as Element | undefined;
  for (const selector of config.remove)
    for (const node of clone?.querySelectorAll(selector) ?? []) node.remove();
  const content = normalize(clone?.textContent ?? '');
  const canonical =
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href || rawUrl;
  const successful = title.length > 0 && content.length >= 80;
  return articleExtractionResultSchema.parse({
    status: successful ? 'SUCCESS' : 'EXTRACTION_FAILED',
    url: rawUrl,
    canonicalUrl: new URL(canonical, rawUrl).href,
    domain: url.hostname.toLowerCase(),
    title: title || 'Untitled article',
    content,
    wordCount: content ? content.split(/\s+/u).length : 0,
    extractor: {
      name: config.name,
      version: '1.0.0',
      strategy: configuredSource ? 'site-selectors' : 'generic-fallback',
    },
    confidence: successful ? (configuredSource ? 0.95 : 0.78) : 0.25,
    warnings: successful ? [] : ['EXTRACTION_FAILED'],
  });
}

function firstText(document: Document, selectors: string[]): string {
  return normalize(firstElement(document, selectors)?.textContent ?? '');
}
function firstElement(document: Document, selectors: string[]): Element | undefined {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) return element;
  }
  return undefined;
}
function normalize(value: string): string {
  return value.replace(/\s+/gu, ' ').trim();
}

function extractJsonLd(
  document: Document,
  rawUrl: string,
  name: string,
): ArticleExtractionResult | undefined {
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const parsed = JSON.parse(script.textContent ?? '') as unknown;
      for (const candidate of Array.isArray(parsed) ? parsed : [parsed]) {
        if (!candidate || typeof candidate !== 'object') continue;
        const value = candidate as Record<string, unknown>;
        const title = typeof value.headline === 'string' ? normalize(value.headline) : '';
        const content = typeof value.articleBody === 'string' ? normalize(value.articleBody) : '';
        if (
          !['NewsArticle', 'Article'].includes(String(value['@type'])) ||
          !title ||
          content.length < 80
        )
          continue;
        const canonical =
          typeof value.mainEntityOfPage === 'string' ? value.mainEntityOfPage : rawUrl;
        return articleExtractionResultSchema.parse({
          status: 'SUCCESS',
          url: rawUrl,
          canonicalUrl: new URL(canonical, rawUrl).href,
          domain: new URL(rawUrl).hostname,
          title,
          content,
          wordCount: content.split(/\s+/u).length,
          extractor: { name, version: '1.0.0', strategy: 'json-ld' },
          confidence: 0.98,
          warnings: [],
        });
      }
    } catch {
      /* Invalid publisher JSON-LD falls through to site selectors. */
    }
  }
  return undefined;
}
