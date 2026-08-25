import { Injectable } from '@nestjs/common';
import { filter, type Observable, Subject } from 'rxjs';

export type RealtimeNotification = {
  type: 'SESSION_CHANGED';
  installationId: string;
  sessionId: string;
  occurredAt: string;
};
@Injectable()
export class RealtimePublisher {
  private readonly notifications = new Subject<RealtimeNotification>();
  publishSessionChanged(installationId: string, sessionId: string): void {
    this.notifications.next({
      type: 'SESSION_CHANGED',
      installationId,
      sessionId,
      occurredAt: new Date().toISOString(),
    });
  }
  eventsFor(installationId?: string): Observable<RealtimeNotification> {
    return this.notifications.pipe(
      filter((event) => !installationId || event.installationId === installationId),
    );
  }
}
