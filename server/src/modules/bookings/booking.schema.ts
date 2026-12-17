import { z } from 'zod';
import { objectIdSchema as id } from '../providers/provider.schema';
import { paginationQuerySchema } from '../../utils/pagination';

export const optionsSchema = z.object({ provider: id.optional(), service: id.optional() })
  .refine(q => Boolean(q.provider || q.service), 'Choose a service or provider');
export const createSchema = z.strictObject({
  provider: id, service: id,
  scheduledStart: z.iso.datetime().transform(value => new Date(value))
    .refine(date => date.getTime() > Date.now() && !date.getUTCSeconds() && !date.getUTCMilliseconds(), 'Choose a future minute'),
  address: z.strictObject({
    line1: z.string().trim().min(1).max(250), city: z.string().trim().min(1).max(100),
    latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180),
  }),
  patientNotes: z.string().trim().max(2000).optional(),
  expectedTotal: z.number().int().nonnegative(),
  duration: z.number().int().min(15).max(1440),
});
export const listSchema = paginationQuerySchema.extend({ view: z.enum(['active', 'history']).default('active') });
export const actionSchema = z.strictObject({
  action: z.enum(['accept', 'reject', 'cancel', 'complete']),
  reason: z.string().trim().max(500).optional(),
});
export type RequestInput = z.infer<typeof createSchema>;
export type Decision = z.infer<typeof actionSchema>;
