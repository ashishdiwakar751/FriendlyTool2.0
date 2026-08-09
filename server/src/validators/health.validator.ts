import { z } from 'zod';

export const healthCheckSchema = z.object({
  query: z.object({
    verbose: z.enum(['true', 'false']).optional(),
  }),
});

export type HealthCheckQuery = z.infer<typeof healthCheckSchema>;
