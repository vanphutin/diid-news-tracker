import { readingEventSchema, type ReadingEvent } from '../events/reading-event.schema.js';

export class InMemoryEventTransport {
  readonly events: ReadingEvent[] = [];

  send(raw: unknown): void {
    this.events.push(readingEventSchema.parse(raw));
  }
}
