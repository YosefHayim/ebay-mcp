import { string } from 'zod';

export const NOTIFICATION_API_PATH = '/commerce/notification/v1';

export const continuationTokenField = string()
  .optional()
  .describe(
    'This string value can be used to return the next page in the result set.',
  );
