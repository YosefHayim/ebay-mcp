import { int } from 'zod';

export const limitField = int()
  .min(1)
  .optional()
  .describe(
    'The value passed in this query parameter sets the maximum number of records to return per page of data.',
  );
