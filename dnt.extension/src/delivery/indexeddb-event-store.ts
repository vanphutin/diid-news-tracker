import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ReadingEvent } from '../events/reading-event.schema.js';

export type QueuedEvent = {
  event: ReadingEvent;
  attempts: number;
  nextAttemptAt: number;
  enqueuedAt: number;
};
interface QueueDatabase extends DBSchema {
  events: { key: string; value: QueuedEvent; indexes: { 'by-next-attempt': number } };
}

export class IndexedDbEventStore {
  private readonly database: Promise<IDBPDatabase<QueueDatabase>>;
  constructor(public readonly databaseName = 'dnt-event-queue') {
    this.database = openDB<QueueDatabase>(databaseName, 1, {
      upgrade(db) {
        const store = db.createObjectStore('events', { keyPath: 'event.eventId' });
        store.createIndex('by-next-attempt', 'nextAttemptAt');
      },
    });
  }
  async put(event: ReadingEvent, now = Date.now()): Promise<void> {
    const db = await this.database;
    await db.put('events', { event, attempts: 0, nextAttemptAt: now, enqueuedAt: now });
  }
  async listReady(now: number, limit = 100): Promise<QueuedEvent[]> {
    const all = await this.listAll();
    return all.filter((item) => item.nextAttemptAt <= now).slice(0, limit);
  }
  async listAll(): Promise<QueuedEvent[]> {
    const db = await this.database;
    return db.getAll('events');
  }
  async count(): Promise<number> {
    const db = await this.database;
    return db.count('events');
  }
  async remove(eventIds: string[]): Promise<void> {
    const db = await this.database;
    const tx = db.transaction('events', 'readwrite');
    await Promise.all([...eventIds.map((id) => tx.store.delete(id)), tx.done]);
  }
  async scheduleRetry(items: QueuedEvent[], nextAttemptAt: number): Promise<void> {
    const db = await this.database;
    const tx = db.transaction('events', 'readwrite');
    for (const item of items)
      await tx.store.put({ ...item, attempts: item.attempts + 1, nextAttemptAt });
    await tx.done;
  }
}
