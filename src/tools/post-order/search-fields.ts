/** Fields that every Post-Order search takes. */
import { int, string } from 'zod';

export const transactionIdField = string()
  .optional()
  .describe('Only this line item. Needs itemId too.');

export const offsetField = int()
  .min(0)
  .optional()
  .describe('How many results to skip.');
