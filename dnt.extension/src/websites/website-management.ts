import {
  websiteConfigSchema,
  websiteDraftSchema,
  type TestedWebsiteConfig,
  type WebsiteConfig,
  type WebsiteDraft,
  type WebsitePreview,
} from './website-config.schema.js';

export interface WebsiteConfigStore {
  list(): Promise<WebsiteConfig[]>;
  put(value: WebsiteConfig): Promise<void>;
  remove(id: string): Promise<void>;
}
export interface PermissionGateway {
  contains(origin: string): Promise<boolean>;
  request(origin: string): Promise<boolean>;
  remove(origin: string): Promise<boolean>;
}
export interface WebsiteTester {
  test(draft: WebsiteDraft): Promise<WebsitePreview[]>;
}
export interface ScriptRegistrar {
  register(config: WebsiteConfig): Promise<void>;
  unregister(id: string): Promise<void>;
}

export class WebsiteManagementService {
  constructor(
    private readonly store: WebsiteConfigStore,
    private readonly permissions: PermissionGateway,
    private readonly tester: WebsiteTester,
    private readonly registrar: ScriptRegistrar,
  ) {}
  async testDraft(raw: unknown): Promise<TestedWebsiteConfig> {
    const draft = websiteDraftSchema.parse(raw);
    this.validateUrls(draft);
    const origin = this.origin(draft.domain);
    if (!(await this.permissions.contains(origin)) && !(await this.permissions.request(origin)))
      throw new Error('HOST_PERMISSION_DENIED');
    const previews = await this.tester.test(draft);
    const confidence =
      previews.length === draft.sampleUrls.length
        ? Math.min(...previews.map((item) => item.confidence))
        : 0;
    const passed =
      previews.length > 0 &&
      previews.every((item) => item.wordCount > 0 && item.title.length > 0) &&
      previews.every((item) => (item.articleLikelihood ?? 0) >= 0.5) &&
      confidence >= 0.75;
    return { ...draft, previews, confidence, status: passed ? 'READY_FOR_PREVIEW' : 'TEST_FAILED' };
  }
  async saveAndEnable(tested: TestedWebsiteConfig): Promise<WebsiteConfig> {
    if (tested.status !== 'READY_FOR_PREVIEW' || tested.confidence < 0.75)
      throw new Error('CONFIG_NOT_READY');
    const config = websiteConfigSchema.parse({ ...tested, enabled: true });
    await this.store.put(config);
    await this.registrar.register(config);
    return config;
  }
  async delete(
    config: WebsiteDraft & { enabled: boolean },
    revokePermission: boolean,
  ): Promise<void> {
    if (config.kind === 'BUILT_IN') throw new Error('BUILT_IN_CANNOT_BE_DELETED');
    await this.registrar.unregister(config.id);
    await this.store.remove(config.id);
    if (revokePermission) await this.permissions.remove(this.origin(config.domain));
  }
  private validateUrls(draft: WebsiteDraft): void {
    for (const sample of draft.sampleUrls) {
      const url = new URL(sample);
      if (url.protocol !== 'https:' || url.hostname !== draft.domain)
        throw new Error('SAMPLE_DOMAIN_MISMATCH');
    }
    for (const pattern of draft.urlPatterns) {
      const normalized = pattern.replace(/\*/gu, 'sample');
      const url = new URL(normalized);
      if (url.protocol !== 'https:' || url.hostname !== draft.domain)
        throw new Error('PATTERN_DOMAIN_MISMATCH');
    }
  }
  private origin(domain: string): string {
    return `https://${domain}/*`;
  }
}
