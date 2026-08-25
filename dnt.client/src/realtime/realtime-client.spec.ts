import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { connectRealtime, type EventSourceLike } from './realtime-client.js';

class FakeEventSource implements EventSourceLike {
  onopen: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  listeners = new Map<string, (event: Event) => void>();
  addEventListener(type: string, listener: (event: Event) => void) {
    this.listeners.set(type, listener);
  }
  close() {}
  emit(type: string) {
    this.listeners.get(type)?.(new Event(type));
  }
}

describe('realtime client seam', () => {
  it('invalidates authoritative REST queries on a session notification', () => {
    const source = new FakeEventSource();
    const queryClient = new QueryClient();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    connectRealtime(
      queryClient,
      'installation-1',
      () => source,
      () => undefined,
    );
    source.emit('session-changed');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['sessions'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['articles'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['analytics'] });
  });
  it('surfaces connected and disconnected states', () => {
    const source = new FakeEventSource();
    const states: string[] = [];
    connectRealtime(
      new QueryClient(),
      undefined,
      () => source,
      (state) => states.push(state),
    );
    source.onopen?.(new Event('open'));
    source.onerror?.(new Event('error'));
    expect(states).toEqual(['connecting', 'connected', 'disconnected']);
  });
});
