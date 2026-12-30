/** Wraps a value in its eBay XML element, and leaves the element out when there is no value. */
export function createElementWhenGiven(
  elementName: string,
  givenValue: string | string[] | undefined,
) {
  if (givenValue == null) {
    return undefined;
  }

  return { [elementName]: givenValue };
}
