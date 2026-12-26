import { describe, expect, test } from 'vitest';

import { isFeedByteRangeAllowed } from './feed-byte-range.js';

describe('isFeedByteRangeAllowed', function describeFeedByteRange() {
  test.each([
    'bytes=0-10485759',
    'bytes=0-104857599',
    'bytes=5-5',
  ])('allows %s', function allowsValidByteRange(byteRange) {
    expect(isFeedByteRangeAllowed(byteRange)).toBe(true);
  });

  test.each([
    'bytes=0-104857600',
    'bytes=5-1',
    'items=0-1',
    'bytes=0-',
    'bytes=0-1\r\nX: y',
    'bytes=0-1-2',
    'bytes=-5',
    'bytes=a-b',
    'bytes= 0-1',
    'bytes=1234567890123-1234567890124',
  ])('refuses %j', function refusesInvalidByteRange(byteRange) {
    expect(isFeedByteRangeAllowed(byteRange)).toBe(false);
  });
});
