import type { TrackerSignal } from '../tracking/attention-tracker.js';
import type { ArticleExtractionResult } from './article-extraction.js';

export function toDocumentOpenedSignal(
  extraction: ArticleExtractionResult,
  browser: Omit<
    Extract<TrackerSignal, { type: 'DOCUMENT_OPENED' }>,
    'type' | 'page' | 'article' | 'reason'
  >,
): Extract<TrackerSignal, { type: 'DOCUMENT_OPENED' }> {
  return {
    type: 'DOCUMENT_OPENED',
    ...browser,
    page: {
      url: extraction.url,
      canonicalUrl: extraction.canonicalUrl,
      domain: extraction.domain,
      title: extraction.title,
    },
    ...(extraction.status === 'SUCCESS'
      ? { article: { content: extraction.content, wordCount: extraction.wordCount } }
      : { reason: 'EXTRACTION_FAILED' }),
  };
}
