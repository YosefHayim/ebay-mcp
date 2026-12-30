import { int } from 'zod';

export const limitField = int()
  .min(1)
  .optional()
  .describe('How many records to return per page.');
