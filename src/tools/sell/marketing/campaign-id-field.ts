import { string } from 'zod';

export const campaignIdField = string()
  .min(1)
  .describe('The campaign ID, from ebay_get_campaigns.');
