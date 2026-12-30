import { string } from 'zod';

export const lookBackDaysField = string()
  .optional()
  .describe(
    'How many days back to look for tasks. Do not send it together with dateRange.',
  );
