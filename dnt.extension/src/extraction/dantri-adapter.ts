import { selectorExtraction, type WebsiteAdapter } from './article-extraction.js';

export class DanTriAdapter implements WebsiteAdapter {
  readonly extractorName = 'dantri';
  supports(url: URL): boolean {
    return url.hostname === 'dantri.com.vn' || url.hostname.endsWith('.dantri.com.vn');
  }
  extract(document: Document, url: string) {
    return selectorExtraction(document, url, {
      name: 'dantri',
      domains: ['dantri.com.vn'],
      title: ['h1.title-page', 'h1'],
      content: ['.singular-content', 'article.singular-container'],
      remove: ['.singular-related', '.related-news', 'script', 'style'],
    });
  }
}
