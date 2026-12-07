import { describe, expect, test } from 'vitest';

import { cleanEbayErrorMessage } from './ebay-error-message.js';

describe('cleanEbayErrorMessage', () => {
  test('removes terminal escapes, bells, and bidirectional marks', () => {
    const errorMessage =
      'Bad \u001B[31mtoken\u001B[0m\u0007 \u001B]8;;https://a.example\u0007here\u202E\u200B.';

    const cleanedMessage = cleanEbayErrorMessage(errorMessage);

    expect(cleanedMessage).toBe('Bad [31mtoken[0m ]8;;https://a.examplehere.');
  });

  test('removes line separators and the Arabic letter mark', () => {
    const cleanedMessage = cleanEbayErrorMessage('a\u2028b\u2029c\u061Cd');

    expect(cleanedMessage).toBe('abcd');
  });

  test('keeps tabs, line breaks, and letters from other languages', () => {
    const cleanedMessage = cleanEbayErrorMessage('Zeile 1\tÄ\nשורה 2 😀');

    expect(cleanedMessage).toBe('Zeile 1\tÄ\nשורה 2 😀');
  });

  test('cuts a long message at a whole character', () => {
    const cleanedMessage = cleanEbayErrorMessage('😀'.repeat(5000));

    expect(cleanedMessage).toBe(`${'😀'.repeat(4000)}… (cut)`);
  });
});
