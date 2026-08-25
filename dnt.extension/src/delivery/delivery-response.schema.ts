import { z } from 'zod';

export const deliveryResponseSchema = z.object({
  accepted: z.array(z.string().uuid()),
  duplicates: z.array(z.string().uuid()),
  rejected: z.array(z.object({ eventId: z.string(), reason: z.string() })),
});
export type DeliveryResponse = z.infer<typeof deliveryResponseSchema>;
