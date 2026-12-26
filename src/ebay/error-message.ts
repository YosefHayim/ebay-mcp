/** Makes text eBay sent safe to print in a terminal or show to a model. */
import { type CharacterRange, removeCharacters } from '../characters.js';

const MAX_ERROR_CHARACTERS = 4000;

const HIDDEN_CHARACTERS: CharacterRange[] = [
  // Control characters, except tab (0009) and line feed (000A).
  { first: '\u0000', last: '\u0008' },
  { first: '\u000B', last: '\u001F' },
  { first: '\u007F', last: '\u009F' },
  // The Arabic letter mark.
  { first: '\u061C', last: '\u061C' },
  // Zero-width characters and direction marks.
  { first: '\u200B', last: '\u200F' },
  // Line and paragraph separators, and characters that change the text direction.
  { first: '\u2028', last: '\u202E' },
  { first: '\u2060', last: '\u2069' },
  // The byte order mark.
  { first: '\uFEFF', last: '\uFEFF' },
];

/**
 * Removes characters that could move the cursor, change colors, or hide text,
 * and cuts a long message at a whole character.
 */
export function cleanEbayErrorMessage(errorMessage: string): string {
  const visibleMessage = removeCharacters(errorMessage, HIDDEN_CHARACTERS);
  const visibleCharacters = Array.from(visibleMessage);

  if (visibleCharacters.length <= MAX_ERROR_CHARACTERS) {
    return visibleMessage;
  }

  const keptCharacters = visibleCharacters.slice(0, MAX_ERROR_CHARACTERS);
  return `${keptCharacters.join('')}… (cut)`;
}
