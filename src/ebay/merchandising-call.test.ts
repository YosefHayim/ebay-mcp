import { describe, expect, test } from 'vitest';

import { readMerchandisingReply } from './merchandising-call.js';

describe('readMerchandisingReply', function describeMerchandisingReply() {
  test('explains in plain words that the reply is not a set of fields', function explainsReplyWithoutFields() {
    function readTextReply() {
      readMerchandisingReply('getMostWatchedItems', 'Service unavailable');
    }

    expect(readTextReply).toThrow(
      new Error('✖ Invalid input: expected record, received string'),
    );
  });

  test('explains in plain words that eBay did not say whether the call worked', function explainsReplyWithoutCallStatus() {
    function readReplyWithoutOutcome() {
      readMerchandisingReply('getMostWatchedItems', {
        getMostWatchedItemsResponse: {},
      });
    }

    expect(readReplyWithoutOutcome).toThrow(
      new Error(
        '✖ Invalid input: expected string, received undefined\n  → at ack',
      ),
    );
  });
});
