import { firstValueFrom, take, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { RealtimePublisher } from '../src/realtime/realtime.publisher.js';

describe('RealtimePublisher stream seam', () => {
  it('filters session notifications by installation id', async () => {
    const publisher = new RealtimePublisher();
    const received = firstValueFrom(
      publisher.eventsFor('30000000-0000-4000-8000-000000000001').pipe(take(1), toArray()),
    );
    publisher.publishSessionChanged('other', 'session-other');
    publisher.publishSessionChanged('30000000-0000-4000-8000-000000000001', 'session-1');
    await expect(received).resolves.toEqual([
      expect.objectContaining({ type: 'SESSION_CHANGED', sessionId: 'session-1' }),
    ]);
  });
});
