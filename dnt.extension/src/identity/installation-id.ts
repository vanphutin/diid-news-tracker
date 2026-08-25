export interface InstallationStorage {
  get(): Promise<string | undefined>;
  set(value: string): Promise<void>;
}

export async function getOrCreateInstallationId(
  storage: InstallationStorage,
  createId: () => string,
): Promise<string> {
  const existing = await storage.get();
  if (existing) return existing;
  const created = createId();
  await storage.set(created);
  return created;
}

export const chromeInstallationStorage: InstallationStorage = {
  async get() {
    const result = await chrome.storage.local.get('installationId');
    return typeof result.installationId === 'string' ? result.installationId : undefined;
  },
  async set(value) {
    await chrome.storage.local.set({ installationId: value });
  },
};
