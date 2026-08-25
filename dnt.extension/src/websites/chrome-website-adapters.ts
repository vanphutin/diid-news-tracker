import {
  websiteConfigSchema,
  type WebsiteConfig,
  type WebsiteDraft,
  type WebsitePreview,
} from './website-config.schema.js';
import type {
  PermissionGateway,
  ScriptRegistrar,
  WebsiteConfigStore,
  WebsiteTester,
} from './website-management.js';
import { sanitizeStructuralSnapshot, type StructuralSnapshot } from './ai-onboarding.js';

const STORAGE_KEY = 'websiteConfigs';
export class ChromeWebsiteConfigStore implements WebsiteConfigStore {
  async list(): Promise<WebsiteConfig[]> {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return Array.isArray(result[STORAGE_KEY])
      ? result[STORAGE_KEY].map((item) => websiteConfigSchema.parse(item))
      : [];
  }
  async put(value: WebsiteConfig): Promise<void> {
    const items = await this.list();
    await chrome.storage.local.set({
      [STORAGE_KEY]: [...items.filter((item) => item.id !== value.id), value],
    });
  }
  async remove(id: string): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEY]: (await this.list()).filter((item) => item.id !== id),
    });
  }
}
export const chromePermissionGateway: PermissionGateway = {
  contains: (origin) => chrome.permissions.contains({ origins: [origin] }),
  request: (origin) => chrome.permissions.request({ origins: [origin] }),
  remove: (origin) => chrome.permissions.remove({ origins: [origin] }),
};
export const chromeScriptRegistrar: ScriptRegistrar = {
  async register(config) {
    await chrome.scripting.unregisterContentScripts({ ids: [config.id] }).catch(() => undefined);
    await chrome.scripting.registerContentScripts([
      {
        id: config.id,
        matches: config.urlPatterns,
        js: ['custom-content-script.js'],
        runAt: 'document_idle',
        persistAcrossSessions: true,
      },
    ]);
  },
  async unregister(id) {
    await chrome.scripting.unregisterContentScripts({ ids: [id] }).catch(() => undefined);
  },
};
export const chromeWebsiteTester: WebsiteTester = {
  async test(draft: WebsiteDraft): Promise<WebsitePreview[]> {
    const previews: WebsitePreview[] = [];
    for (const sampleUrl of draft.sampleUrls) {
      const tab = await chrome.tabs.create({ url: sampleUrl, active: false });
      if (tab.id === undefined) throw new Error('TEST_TAB_UNAVAILABLE');
      try {
        await waitForComplete(tab.id);
        const [result] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: extractPreview,
          args: [draft.selectors.title, draft.selectors.content, sampleUrl],
        });
        if (!result?.result) throw new Error('TEST_EXTRACTION_FAILED');
        previews.push(result.result);
      } finally {
        await chrome.tabs.remove(tab.id);
      }
    }
    return previews;
  },
};
export const chromeSnapshotCollector = {
  async collect(sampleUrls: string[]): Promise<StructuralSnapshot[]> {
    const snapshots: StructuralSnapshot[] = [];
    for (const sampleUrl of sampleUrls) {
      const tab = await chrome.tabs.create({ url: sampleUrl, active: false });
      if (tab.id === undefined) throw new Error('ANALYSIS_TAB_UNAVAILABLE');
      try {
        await waitForComplete(tab.id);
        const [result] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: captureStructuralElements,
        });
        snapshots.push(sanitizeStructuralSnapshot(sampleUrl, result?.result ?? []));
      } finally {
        await chrome.tabs.remove(tab.id);
      }
    }
    return snapshots;
  },
};
async function waitForComplete(tabId: number): Promise<void> {
  const current = await chrome.tabs.get(tabId);
  if (current.status === 'complete') return;
  await new Promise<void>((resolve) => {
    const listener = (changedId: number, info: { status?: string }) => {
      if (changedId === tabId && info.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    };
    chrome.tabs.onUpdated.addListener(listener);
  });
}
function extractPreview(
  titleSelector: string,
  contentSelector: string,
  sampleUrl: string,
): WebsitePreview {
  const title =
    document.querySelector(titleSelector)?.textContent?.replace(/\s+/gu, ' ').trim() ?? '';
  const content =
    document.querySelector(contentSelector)?.textContent?.replace(/\s+/gu, ' ').trim() ?? '';
  const wordCount = content ? content.split(/\s+/u).length : 0;
  return {
    sampleUrl,
    title,
    contentSample: content.slice(0, 500),
    wordCount,
    confidence: title && content.length >= 80 ? 0.9 : 0.25,
  };
}

function captureStructuralElements(): unknown[] {
  return [...document.querySelectorAll('main, article, h1, h2, [role], [class], [id]')]
    .filter((element) => !element.closest('form, input, textarea, select'))
    .slice(0, 200)
    .map((element) => ({
      tag: element.tagName.toLowerCase(),
      ...(element.id ? { id: element.id.slice(0, 100) } : {}),
      classes: [...element.classList].slice(0, 5).map((value) => value.slice(0, 100)),
      ...(element.getAttribute('role') ? { role: element.getAttribute('role')!.slice(0, 50) } : {}),
      textLength: Math.min(element.textContent?.length ?? 0, 500_000),
    }));
}
