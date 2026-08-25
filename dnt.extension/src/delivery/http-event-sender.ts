import type { ReadingEvent } from '../events/reading-event.schema.js';
import { deliveryResponseSchema, type DeliveryResponse } from './delivery-response.schema.js';

export async function sendEventBatch(events: ReadingEvent[]): Promise<DeliveryResponse> {
  const response = await fetch('http://localhost:3000/api/events/batch', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ events }),
  });
  if (!response.ok) throw new Error(`DELIVERY_HTTP_${response.status}`);
  return deliveryResponseSchema.parse(await response.json());
}
