import type { ArticleExtractionResult, WebsiteAdapter } from './article-extraction.js';
import { DanTriAdapter } from './dantri-adapter.js';
import { TuoiTreAdapter } from './tuoitre-adapter.js';
import { VnExpressAdapter } from './vnexpress-adapter.js';

export class AdapterRegistry {
  constructor(private readonly adapters: readonly WebsiteAdapter[]) {}
  resolve(rawUrl: string): WebsiteAdapter | undefined {
    let url: URL;
    try {
      url = new URL(rawUrl);
    } catch {
      return undefined;
    }
    if (!['https:', 'http:'].includes(url.protocol)) return undefined;
    return this.adapters.find((adapter) => adapter.supports(url));
  }
  extract(document: Document, rawUrl: string): ArticleExtractionResult | undefined {
    return this.resolve(rawUrl)?.extract(document, rawUrl);
  }
}

export const builtInAdapterRegistry = new AdapterRegistry([
  new VnExpressAdapter(),
  new DanTriAdapter(),
  new TuoiTreAdapter(),
]);
