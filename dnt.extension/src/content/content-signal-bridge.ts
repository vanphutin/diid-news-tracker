import type { PageIdentity, ReadingEvent } from '../events/reading-event.schema.js';

type RuntimeSignal =
  | {
      type: 'DOCUMENT_OPENED';
      at: number;
      page: PageIdentity;
      article?: ReadingEvent['article'];
      reason?: string;
      visible: boolean;
      windowFocused: boolean;
    }
  | { type: 'VISIBILITY_CHANGED'; at: number; visible: boolean }
  | { type: 'INTERACTION'; at: number; interactionType: string }
  | { type: 'HEARTBEAT'; at: number }
  | { type: 'DOCUMENT_LEFT'; at: number; reason: string };

export function startContentSignalBridge(
  page: PageIdentity,
  article?: ReadingEvent['article'],
  reason?: string,
  heartbeatMs = 5_000,
): () => void {
  let left = false;
  const send = (signal: RuntimeSignal) =>
    void chrome.runtime.sendMessage({ kind: 'TRACKING_SIGNAL', signal });
  const visibility = () =>
    send({ type: 'VISIBILITY_CHANGED', at: Date.now(), visible: !document.hidden });
  const interaction = (event: Event) =>
    send({ type: 'INTERACTION', at: Date.now(), interactionType: event.type });
  const leave = () => {
    if (left) return;
    left = true;
    send({ type: 'DOCUMENT_LEFT', at: Date.now(), reason: 'pagehide' });
  };

  send({
    type: 'DOCUMENT_OPENED',
    at: Date.now(),
    page,
    ...(article ? { article } : {}),
    ...(reason ? { reason } : {}),
    visible: !document.hidden,
    windowFocused: document.hasFocus(),
  });
  document.addEventListener('visibilitychange', visibility);
  for (const type of ['click', 'keydown', 'scroll', 'pointermove'])
    document.addEventListener(type, interaction, { passive: true });
  window.addEventListener('pagehide', leave);
  const heartbeat = window.setInterval(
    () => send({ type: 'HEARTBEAT', at: Date.now() }),
    heartbeatMs,
  );

  return () => {
    window.clearInterval(heartbeat);
    document.removeEventListener('visibilitychange', visibility);
    for (const type of ['click', 'keydown', 'scroll', 'pointermove'])
      document.removeEventListener(type, interaction);
    window.removeEventListener('pagehide', leave);
  };
}
