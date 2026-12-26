import { describe, expect, test } from 'vitest';

import { readGraphqlReply } from './graphql-reply.js';

describe('readGraphqlReply', () => {
  test('explains in plain words what is wrong with an unexpected reply', () => {
    function readUnexpectedReply() {
      readGraphqlReply('createListing', { errors: 'Service unavailable' });
    }

    expect(readUnexpectedReply).toThrow(
      new Error(
        '✖ Invalid input: expected array, received string\n  → at errors',
      ),
    );
  });
});
