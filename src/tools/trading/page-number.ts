/** The page field that Trading API list tools share. */
import { number } from 'zod';

export const pageNumberField = number()
  .int()
  .min(1)
  .default(1)
  .describe('Page to return, starting at 1.');
