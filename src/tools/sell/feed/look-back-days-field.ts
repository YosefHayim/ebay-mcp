import { string } from 'zod';

export const lookBackDaysField = string()
  .optional()
  .describe(
    'The number of previous days in which to search for tasks. Do not use with the date_range parameter.',
  );
