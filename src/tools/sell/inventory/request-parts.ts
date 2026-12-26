import { string } from 'zod';

export const INVENTORY_API_PATH = '/sell/inventory/v1';

export const limitField = string()
  .optional()
  .describe(
    'The value passed in this query parameter sets the maximum number of records to return per page of data.',
  );
