import type { QueryClient } from '@tanstack/react-query';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected';
export interface EventSourceLike {
  onopen: ((event: Event) => void) | null;
  onerror: ((event: Event) => void) | null;
  addEventListener(type: string, listener: (event: Event) => void): void;
  close(): void;
}

export function connectRealtime(
  queryClient: QueryClient,
  installationId: string | undefined,
  createSource: (url: string) => EventSourceLike = (url) => new EventSource(url),
  onState: (state: ConnectionState) => void,
): () => void {
  const configuredBase: unknown = import.meta.env.VITE_API_BASE_URL;
  const base = typeof configuredBase === 'string' ? configuredBase : 'http://localhost:3000/api';
  const query = installationId ? `?installationId=${encodeURIComponent(installationId)}` : '';
  onState('connecting');
  const source = createSource(`${base}/realtime/events${query}`);
  source.onopen = () => onState('connected');
  source.onerror = () => onState('disconnected');
  source.addEventListener('session-changed', () => {
    void queryClient.invalidateQueries({ queryKey: ['sessions'] });
    void queryClient.invalidateQueries({ queryKey: ['articles'] });
    void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    void queryClient.invalidateQueries({ queryKey: ['installations'] });
  });
  return () => source.close();
}
