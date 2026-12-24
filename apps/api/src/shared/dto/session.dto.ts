import { z } from 'zod';

export const RequestOpenSessionDto = z.object({ password: z.string().max(1000) });
