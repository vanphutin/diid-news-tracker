import type { ReadingEvent } from '../events/reading-event.schema.js';
import { deliveryResponseSchema } from './delivery-response.schema.js';
import type { DeliveryResponse } from './delivery-response.schema.js';
import type { IndexedDbEventStore } from './indexeddb-event-store.js';

type Sender = (events: ReadingEvent[]) => Promise<DeliveryResponse>;
type Timing = { now: () => number; random: () => number };

export class DurableDelivery {
  private readonly timing: Timing;
  private activeFlush?: Promise<{ sent: number; retained: number }>;
  constructor(
    private readonly store: IndexedDbEventStore,
    private readonly sender: Sender,
    timing?: Partial<Timing>,
  ) {
    this.timing = { now: timing?.now ?? Date.now, random: timing?.random ?? Math.random };
  }
  async enqueue(event: ReadingEvent): Promise<void> {
    await this.store.put(event, this.timing.now());
  }
  async flush(): Promise<{ sent: number; retained: number }> {
    if (this.activeFlush) return this.activeFlush;
    this.activeFlush = this.performFlush();
    try {
      return await this.activeFlush;
    } finally {
      this.activeFlush = undefined;
    }
  }
  private async performFlush(): Promise<{ sent: number; retained: number }> {
    const items = await this.store.listReady(this.timing.now());
    if (items.length === 0) return { sent: 0, retained: await this.store.count() };
    try {
      const response = deliveryResponseSchema.parse(
        await this.sender(items.map((item) => item.event)),
      );
      const acknowledged = [
        ...response.accepted,
        ...response.duplicates,
        ...response.rejected.map((item) => item.eventId),
      ];
      await this.store.remove(acknowledged);
      return {
        sent: response.accepted.length + response.duplicates.length,
        retained: await this.store.count(),
      };
    } catch {
      const attempt = Math.max(...items.map((item) => item.attempts + 1));
      const base = Math.min(300_000, 1_000 * 2 ** Math.min(attempt - 1, 8));
      const delay = Math.round(base + base * 0.2 * this.timing.random());
      await this.store.scheduleRetry(items, this.timing.now() + delay);
      return { sent: 0, retained: await this.store.count() };
    }
  }
}
