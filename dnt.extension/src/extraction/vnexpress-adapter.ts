import { selectorExtraction, type WebsiteAdapter } from './article-extraction.js';

export class VnExpressAdapter implements WebsiteAdapter {
  readonly extractorName = 'vnexpress';
  supports(url: URL): boolean {
    return url.hostname === 'vnexpress.net' || url.hostname.endsWith('.vnexpress.net');
  }
  extract(document: Document, url: string) {
    return selectorExtraction(document, url, {
      name: 'vnexpress',
      domains: ['vnexpress.net'],
      title: ['h1.title-detail', 'h1'],
      content: ['article.fck_detail', '.fck_detail'],
      remove: ['.related-news', '.box-tinlienquan', 'script', 'style'],
    });
  }
}
