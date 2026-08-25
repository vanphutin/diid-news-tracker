import type { PageIdentity, ReadingEvent } from '../events/reading-event.schema.js';

export type TrackerSignal =
  | {
      type: 'DOCUMENT_OPENED';
      at: number;
      tabId: number;
      windowId?: number;
      page: PageIdentity;
      article?: ReadingEvent['article'];
      reason?: string;
      visible: boolean;
      tabActive: boolean;
      windowFocused: boolean;
    }
  | { type: 'VISIBILITY_CHANGED'; at: number; visible: boolean }
  | { type: 'TAB_ACTIVE_CHANGED'; at: number; active: boolean }
  | { type: 'WINDOW_FOCUS_CHANGED'; at: number; focused: boolean }
  | { type: 'INTERACTION'; at: number; interactionType: string }
  | { type: 'HEARTBEAT'; at: number }
  | { type: 'DOCUMENT_LEFT'; at: number; reason: string };

export type AttentionTrackerOptions = {
  installationId: string;
  idleTimeoutMs: number;
  createId: () => string;
  emit: (event: ReadingEvent) => void;
};

type OpenDocument = {
  sessionId: string;
  page: PageIdentity;
  article?: ReadingEvent['article'];
  tabId: number;
  windowId?: number;
  visible: boolean;
  tabActive: boolean;
  windowFocused: boolean;
  lastInteractionAt: number;
  active: boolean;
  sequence: number;
  closed: boolean;
};

export class AttentionTracker {
  private document?: OpenDocument;

  constructor(private readonly options: AttentionTrackerOptions) {}

  handle(signal: TrackerSignal): void {
    if (signal.type === 'DOCUMENT_OPENED') {
      this.open(signal);
      return;
    }
    if (!this.document || this.document.closed) return;
    if (signal.type === 'DOCUMENT_LEFT') {
      this.emit('PAGE_LEAVE', signal.at, signal.reason);
      this.document.closed = true;
      this.document.active = false;
      return;
    }
    if (signal.type === 'VISIBILITY_CHANGED') this.document.visible = signal.visible;
    if (signal.type === 'TAB_ACTIVE_CHANGED') this.document.tabActive = signal.active;
    if (signal.type === 'WINDOW_FOCUS_CHANGED') this.document.windowFocused = signal.focused;
    if (signal.type === 'INTERACTION') this.document.lastInteractionAt = signal.at;
    this.reconcile(signal.at, signal.type === 'INTERACTION' ? signal.interactionType : undefined);
  }

  private open(signal: Extract<TrackerSignal, { type: 'DOCUMENT_OPENED' }>): void {
    if (this.document && !this.document.closed) this.emit('PAGE_LEAVE', signal.at, 'navigation');
    this.document = {
      sessionId: this.options.createId(),
      page: signal.page,
      article: signal.article,
      tabId: signal.tabId,
      windowId: signal.windowId,
      visible: signal.visible,
      tabActive: signal.tabActive,
      windowFocused: signal.windowFocused,
      lastInteractionAt: signal.at,
      active: false,
      sequence: 0,
      closed: false,
    };
    this.emit('PAGE_ENTER', signal.at, signal.reason);
    this.reconcile(signal.at);
  }

  private reconcile(at: number, interactionType?: string): void {
    const document = this.document;
    if (!document) return;
    const attentive =
      document.visible &&
      document.tabActive &&
      document.windowFocused &&
      at - document.lastInteractionAt < this.options.idleTimeoutMs;
    if (attentive === document.active) return;
    document.active = attentive;
    this.emit(
      attentive ? 'PAGE_ACTIVE' : 'PAGE_INACTIVE',
      at,
      attentive ? undefined : 'attention_lost',
      interactionType,
    );
  }

  private emit(
    eventType: ReadingEvent['eventType'],
    at: number,
    reason?: string,
    interactionType?: string,
  ): void {
    const document = this.document;
    if (!document) return;
    const event: ReadingEvent = {
      schemaVersion: 1,
      eventId: this.options.createId(),
      sessionId: document.sessionId,
      installationId: this.options.installationId,
      sequence: document.sequence++,
      eventType,
      occurredAt: new Date(at).toISOString(),
      page: document.page,
      browser: {
        tabId: document.tabId,
        ...(document.windowId === undefined ? {} : { windowId: document.windowId }),
        pageVisible: document.visible,
        windowFocused: document.windowFocused,
      },
      ...(eventType === 'PAGE_ENTER' && document.article ? { article: document.article } : {}),
      ...(interactionType ? { activity: { interactionType, idleForMs: 0 } } : {}),
      ...(reason ? { reason } : {}),
    };
    this.options.emit(event);
  }
}
