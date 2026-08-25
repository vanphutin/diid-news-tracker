import { describe, expect, it } from 'vitest';
import { getOrCreateInstallationId, type InstallationStorage } from './installation-id.js';

class MemoryStorage implements InstallationStorage {
  value?: string;
  get(): Promise<string | undefined> {
    return Promise.resolve(this.value);
  }
  set(value: string): Promise<void> {
    this.value = value;
    return Promise.resolve();
  }
}

describe('installation identity storage seam', () => {
  it('creates once and reuses the persisted installation id', async () => {
    const storage = new MemoryStorage();
    let generated = 0;
    const createId = () => `30000000-0000-4000-8000-${String(++generated).padStart(12, '0')}`;
    expect(await getOrCreateInstallationId(storage, createId)).toBe(
      '30000000-0000-4000-8000-000000000001',
    );
    expect(await getOrCreateInstallationId(storage, createId)).toBe(
      '30000000-0000-4000-8000-000000000001',
    );
    expect(generated).toBe(1);
  });
});
