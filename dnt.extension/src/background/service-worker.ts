import {
  chromeInstallationStorage,
  getOrCreateInstallationId,
} from '../identity/installation-id.js';
import { TrackingCore } from '../tracking/tracking-core.js';
import { DurableDelivery } from '../delivery/durable-delivery.js';
import { sendEventBatch } from '../delivery/http-event-sender.js';
import { IndexedDbEventStore } from '../delivery/indexeddb-event-store.js';
import { runtimeMessageSchema } from './runtime-message.schema.js';

const eventStore = new IndexedDbEventStore();
const delivery = new DurableDelivery(eventStore, sendEventBatch);
let lastEventType: string | null = null;
const corePromise = getOrCreateInstallationId(chromeInstallationStorage, () =>
  crypto.randomUUID(),
).then(
  (installationId) =>
    new TrackingCore({
      installationId,
      idleTimeoutMs: 30_000,
      createId: () => crypto.randomUUID(),
      emit: (event) => {
        lastEventType = event.eventType;
        void delivery.enqueue(event).then(() => delivery.flush());
      },
    }),
);

chrome.tabs.onActivated.addListener(({ tabId }) => {
  void corePromise.then((core) =>
    core.handle({ type: 'ACTIVE_TAB_CHANGED', at: Date.now(), tabId }),
  );
});
chrome.windows.onFocusChanged.addListener((windowId) => {
  void corePromise.then((core) =>
    core.handle({
      type: 'WINDOW_FOCUS_CHANGED',
      at: Date.now(),
      focused: windowId !== chrome.windows.WINDOW_ID_NONE,
    }),
  );
});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'flush-events') void delivery.flush();
});
void chrome.alarms.create('flush-events', { periodInMinutes: 1 });
void delivery.flush();

chrome.runtime.onMessage.addListener((raw: unknown, sender, sendResponse) => {
  const message = runtimeMessageSchema.safeParse(raw);
  if (!message.success) return false;
  if (message.data.kind === 'GET_DIAGNOSTICS') {
    void Promise.all([corePromise, eventStore.count()]).then(([, queuedEvents]) =>
      sendResponse({
        installationReady: true,
        queuedEvents,
        lastEventType,
        transport: 'IndexedDB durable queue',
        dashboardUrl: 'http://localhost:5173',
      }),
    );
    return true;
  }
  const tabId = sender.tab?.id;
  if (tabId === undefined) return false;
  const signal = message.data.signal;
  void corePromise.then((core) => core.handle({ ...signal, tabId }));
  sendResponse({ accepted: true });
  return false;
});
