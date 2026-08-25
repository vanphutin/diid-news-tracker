/* eslint-disable @typescript-eslint/require-await */
import { describe, expect, it } from 'vitest';
import {
  WebsiteManagementService,
  type WebsiteConfigStore,
  type PermissionGateway,
  type WebsiteTester,
  type ScriptRegistrar,
} from './website-management.js';
import type { WebsiteConfig } from './website-config.schema.js';

const draft = {
  id: 'custom-example',
  kind: 'USER_DEFINED' as const,
  name: 'Example News',
  domain: 'news.example.com',
  sampleUrls: ['https://news.example.com/article/1'],
  urlPatterns: ['https://news.example.com/article/*'],
  selectors: { title: 'h1.article-title', content: 'article.content' },
};
class MemoryStore implements WebsiteConfigStore {
  items = new Map<string, WebsiteConfig>();
  async list() {
    return [...this.items.values()];
  }
  async put(value: WebsiteConfig) {
    this.items.set(value.id, value);
  }
  async remove(id: string) {
    this.items.delete(id);
  }
}

function harness(confidence = 0.9, articleLikelihood = 0.9) {
  const store = new MemoryStore();
  let requested = 0;
  let registered = 0;
  let revoked = 0;
  const permission: PermissionGateway = {
    contains: async () => false,
    request: async () => {
      requested++;
      return true;
    },
    remove: async () => {
      revoked++;
      return true;
    },
  };
  const tester: WebsiteTester = {
    test: async () => [
      {
        sampleUrl: draft.sampleUrls[0]!,
        title: 'Preview title',
        contentSample: 'Preview content',
        wordCount: 120,
        confidence,
        articleLikelihood,
        articleSignals: ['Article JSON-LD', 'Published date'],
      },
    ],
  };
  const registrar: ScriptRegistrar = {
    register: async () => {
      registered++;
    },
    unregister: async () => undefined,
  };
  return {
    service: new WebsiteManagementService(store, permission, tester, registrar),
    store,
    counts: () => ({ requested, registered, revoked }),
  };
}

describe('manual website management seam', () => {
  it('requires permission, successful tests, preview and explicit save before enabling', async () => {
    const { service, store, counts } = harness();
    const tested = await service.testDraft(draft);
    expect(tested).toMatchObject({ status: 'READY_FOR_PREVIEW', confidence: 0.9 });
    expect(counts()).toMatchObject({ requested: 1, registered: 0 });
    await service.saveAndEnable(tested);
    expect(counts().registered).toBe(1);
    expect(await store.list()).toEqual([
      expect.objectContaining({ id: 'custom-example', enabled: true }),
    ]);
  });

  it('does not enable a selector proposal below the confidence threshold', async () => {
    const { service } = harness(0.74);
    const tested = await service.testDraft(draft);
    expect(tested.status).toBe('TEST_FAILED');
    await expect(service.saveAndEnable(tested)).rejects.toThrow('CONFIG_NOT_READY');
  });

  it('rejects long extracted content without deterministic article evidence', async () => {
    const { service } = harness(0.9, 0.3);
    const tested = await service.testDraft(draft);
    expect(tested).toMatchObject({ status: 'TEST_FAILED', confidence: 0.9 });
    await expect(service.saveAndEnable(tested)).rejects.toThrow('CONFIG_NOT_READY');
  });

  it('forbids deleting built-ins and can revoke permission when deleting custom config', async () => {
    const { service, counts } = harness();
    await expect(
      service.delete({ ...draft, kind: 'BUILT_IN', enabled: true }, true),
    ).rejects.toThrow('BUILT_IN_CANNOT_BE_DELETED');
    await service.delete({ ...draft, enabled: true }, true);
    expect(counts().revoked).toBe(1);
  });
});
