import { string } from 'zod';

export const continuationTokenField = string()
  .optional()
  .describe(
    'This string value can be used to return the next page in the result set.',
  );
