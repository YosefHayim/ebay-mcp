/** Makes text eBay sent safe to print in a terminal or show to a model. */

/** The longest eBay error message kept, counted in characters. */
const MOST_ERROR_CHARACTERS = 4000;

// Matches control characters except tab and line feed (C0, DEL, C1), zero-width marks,
// the Arabic letter mark, line and paragraph separators, bidirectional controls,
// word joiners and the byte order mark.
const HIDDEN_CHARACTER_PATTERN =
  /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/gu;

/**
 * Removes characters that could move the cursor, change colors, or hide text,
 * and cuts a long message at a whole character.
 */
export function cleanEbayErrorMessage(errorMessage: string): string {
  const visibleMessage = errorMessage.replaceAll(HIDDEN_CHARACTER_PATTERN, '');
  const visibleCharacters = Array.from(visibleMessage);
  const isTooLong = visibleCharacters.length > MOST_ERROR_CHARACTERS;

  if (!isTooLong) {
    return visibleMessage;
  }

  const keptCharacters = visibleCharacters.slice(0, MOST_ERROR_CHARACTERS);
  return `${keptCharacters.join('')}… (cut)`;
}
