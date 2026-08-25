/* eslint-disable @typescript-eslint/require-await */
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { ReadingEvent } from '../events/reading-event.schema.js';
import { DurableDelivery } from './durable-delivery.js';
import { IndexedDbEventStore } from './indexeddb-event-store.js';

const databases: string[] = [];
function event(id: number): ReadingEvent {
  return {
    schemaVersion: 1,
    eventId: `10000000-0000-4000-8000-${String(id).padStart(12, '0')}`,
    sessionId: '20000000-0000-4000-8000-000000000001',
    installationId: '30000000-0000-4000-8000-000000000001',
    sequence: id - 1,
    eventType: 'PAGE_ENTER',
    occurredAt: '2026-01-01T00:00:00.000Z',
    page: {
      url: 'https://vnexpress.net/a.html',
      canonicalUrl: 'https://vnexpress.net/a.html',
      domain: 'vnexpress.net',
      title: 'A',
    },
    browser: { tabId: 1, pageVisible: true, windowFocused: true },
  };
}
function store() {
  const name = `dnt-test-${crypto.randomUUID()}`;
  databases.push(name);
  return new IndexedDbEventStore(name);
}
afterEach(async () => {
  for (const name of databases.splice(0)) indexedDB.deleteDatabase(name);
});

describe('durable delivery seam', () => {
  it('persists before send and removes accepted or duplicate acknowledgements', async () => {
    const repository = store();
    let observedPersisted = 0;
    const delivery = new DurableDelivery(repository, async (events) => {
      observedPersisted = await repository.count();
      return { accepted: [events[0]!.eventId], duplicates: [], rejected: [] };
    });
    await delivery.enqueue(event(1));
    await delivery.flush();
    expect(observedPersisted).toBe(1);
    expect(await repository.count()).toBe(0);

    await delivery.enqueue(event(2));
    const duplicateDelivery = new DurableDelivery(repository, async () => ({
      accepted: [],
      duplicates: [event(2).eventId],
      rejected: [],
    }));
    await duplicateDelivery.flush();
    expect(await repository.count()).toBe(0);
  });

  it('survives a new worker instance and retries network failure with bounded backoff', async () => {
    const repository = store();
    await new DurableDelivery(
      repository,
      async () => {
        throw new Error('offline');
      },
      { now: () => 1_000, random: () => 0 },
    ).enqueue(event(1));
    const firstWorker = new DurableDelivery(
      repository,
      async () => {
        throw new Error('offline');
      },
      { now: () => 1_000, random: () => 0 },
    );
    await expect(firstWorker.flush()).resolves.toMatchObject({ sent: 0, retained: 1 });
    const queued = await repository.listAll();
    expect(queued[0]).toMatchObject({ attempts: 1, nextAttemptAt: 2_000 });

    const restartedStore = new IndexedDbEventStore(repository.databaseName);
    const secondWorker = new DurableDelivery(
      restartedStore,
      async () => ({ accepted: [event(1).eventId], duplicates: [], rejected: [] }),
      { now: () => 2_000, random: () => 0 },
    );
    await secondWorker.flush();
    expect(await restartedStore.count()).toBe(0);
  });
});
