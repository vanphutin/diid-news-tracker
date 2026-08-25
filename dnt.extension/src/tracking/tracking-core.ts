import type { PageIdentity, ReadingEvent } from '../events/reading-event.schema.js';
import { AttentionTracker, type AttentionTrackerOptions } from './attention-tracker.js';

export type TrackingCoreSignal =
  | {
      type: 'DOCUMENT_OPENED';
      at: number;
      tabId: number;
      windowId?: number;
      page: PageIdentity;
      article?: ReadingEvent['article'];
      reason?: string;
      visible: boolean;
      windowFocused: boolean;
    }
  | { type: 'ACTIVE_TAB_CHANGED'; at: number; tabId: number }
  | { type: 'VISIBILITY_CHANGED'; at: number; tabId: number; visible: boolean }
  | { type: 'WINDOW_FOCUS_CHANGED'; at: number; focused: boolean }
  | { type: 'INTERACTION'; at: number; tabId: number; interactionType: string }
  | { type: 'HEARTBEAT'; at: number; tabId: number }
  | { type: 'DOCUMENT_LEFT'; at: number; tabId: number; reason: string };

export type TrackingCoreOptions = Omit<AttentionTrackerOptions, 'emit'> & {
  emit: (event: ReadingEvent) => void;
};

export class TrackingCore {
  private readonly trackers = new Map<number, AttentionTracker>();
  private activeTabId?: number;
  private windowFocused = true;

  constructor(private readonly options: TrackingCoreOptions) {}

  handle(signal: TrackingCoreSignal): void {
    if (signal.type === 'DOCUMENT_OPENED') {
      this.activeTabId ??= signal.tabId;
      this.tracker(signal.tabId).handle({
        ...signal,
        tabActive: signal.tabId === this.activeTabId,
        windowFocused: signal.windowFocused && this.windowFocused,
      });
      return;
    }
    if (signal.type === 'ACTIVE_TAB_CHANGED') {
      this.activeTabId = signal.tabId;
      for (const [tabId, tracker] of this.trackers)
        tracker.handle({
          type: 'TAB_ACTIVE_CHANGED',
          at: signal.at,
          active: tabId === signal.tabId,
        });
      return;
    }
    if (signal.type === 'WINDOW_FOCUS_CHANGED') {
      this.windowFocused = signal.focused;
      for (const tracker of this.trackers.values())
        tracker.handle({ type: 'WINDOW_FOCUS_CHANGED', at: signal.at, focused: signal.focused });
      return;
    }
    const tracker = this.trackers.get(signal.tabId);
    if (!tracker) return;
    if (signal.type === 'VISIBILITY_CHANGED') tracker.handle(signal);
    if (signal.type === 'INTERACTION') tracker.handle(signal);
    if (signal.type === 'HEARTBEAT') tracker.handle(signal);
    if (signal.type === 'DOCUMENT_LEFT') tracker.handle(signal);
  }

  private tracker(tabId: number): AttentionTracker {
    let tracker = this.trackers.get(tabId);
    if (!tracker) {
      tracker = new AttentionTracker(this.options);
      this.trackers.set(tabId, tracker);
    }
    return tracker;
  }
}
