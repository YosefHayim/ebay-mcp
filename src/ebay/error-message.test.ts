import { describe, expect, test } from 'vitest';

import { cleanEbayErrorMessage } from './error-message.js';

describe('cleanEbayErrorMessage', function describeErrorMessageCleaning() {
  test('removes terminal escapes, bells, and bidirectional marks', function removesTerminalEscapes() {
    const errorMessage =
      'Bad \u001B[31mtoken\u001B[0m\u0007 \u001B]8;;https://a.example\u0007here\u202E\u200B.';

    const cleanedMessage = cleanEbayErrorMessage(errorMessage);

    expect(cleanedMessage).toBe('Bad [31mtoken[0m ]8;;https://a.examplehere.');
  });

  test('removes line separators and the Arabic letter mark', function removesLineSeparators() {
    const cleanedMessage = cleanEbayErrorMessage('a\u2028b\u2029c\u061Cd');

    expect(cleanedMessage).toBe('abcd');
  });

  test('removes characters at both ends of each hidden range', function removesHiddenRangeEnds() {
    const cleanedMessage = cleanEbayErrorMessage(
      'a\u0000\u0008\u000B\u001F\u007F\u009F\u200B\u200F\u2028\u202E\u2060\u2069\uFEFFb',
    );

    expect(cleanedMessage).toBe('ab');
  });

  test('keeps the characters next to each hidden range', function keepsHiddenRangeNeighbours() {
    const errorMessage = '\u0020~\u00A0\u061B\u061D\u200A\u2010\u2027\u202F';

    expect(cleanEbayErrorMessage(errorMessage)).toBe(errorMessage);
  });

  test('keeps tabs, line breaks, and letters from other languages', function keepsTabsAndOtherLanguages() {
    const cleanedMessage = cleanEbayErrorMessage('Zeile 1\tÄ\nשורה 2 😀');

    expect(cleanedMessage).toBe('Zeile 1\tÄ\nשורה 2 😀');
  });

  test('cuts a long message at a whole character', function cutsLongMessageAtWholeCharacter() {
    const cleanedMessage = cleanEbayErrorMessage('😀'.repeat(5000));

    expect(cleanedMessage).toBe(`${'😀'.repeat(4000)}… (cut)`);
  });
});
