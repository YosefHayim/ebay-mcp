/** Plain checks and cleaning, one character at a time, for text that comes from outside. */

export const UPPERCASE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const LOWERCASE_LETTERS = 'abcdefghijklmnopqrstuvwxyz';
export const DIGITS = '0123456789';

export function hasOnlyCharacters(
  text: string,
  allowedCharacters: string,
): boolean {
  return Array.from(text).every(function isAllowedCharacter(character) {
    return allowedCharacters.includes(character);
  });
}

/** Every character from the first to the last, in Unicode order. */
export interface CharacterRange {
  first: string;
  last: string;
}

export function removeCharacters(
  text: string,
  unwantedRanges: CharacterRange[],
): string {
  const keptCharacters = Array.from(text).filter(
    function isOutsideUnwantedRanges(character) {
      const isUnwanted = unwantedRanges.some(function holdsCharacter(range) {
        return character >= range.first && character <= range.last;
      });

      return !isUnwanted;
    },
  );

  return keptCharacters.join('');
}
