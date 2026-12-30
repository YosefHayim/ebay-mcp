import {
  InMemoryTransport,
  LATEST_PROTOCOL_VERSION,
  type JSONRPCMessage,
} from '@modelcontextprotocol/server';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { EbayClient } from './ebay/client.js';
import { createEbayMcpServer } from './server.js';
import { pickToolFamilies } from './tools/tool-families.js';

const WATCH_LISTING = {
  marketplace: 'EBAY_US',
  product: { title: 'Seiko 5 watch' },
};

const ACCEPTED_CHECK = {
  data: {
    createListing: {
      __typename: 'CreateListingValidationSuccess',
      listing: { listingId: '0' },
    },
  },
};

const REFUSED_CHECK = {
  data: {
    createListing: {
      __typename: 'CreateListingValidationError',
      violations: [{ violationDescription: 'Brand is missing' }],
    },
  },
};

const PUBLISHED_LISTING = {
  data: {
    createListing: {
      __typename: 'CreateListingSuccess',
      listing: { listingId: '110587051479' },
    },
  },
};

const PHOTO_COMMAND_FAMILIES = [
  'commerce-media',
  'sell-inventory-mapping',
  'sell-listing',
  'commerce-taxonomy',
  'sell-metadata',
  'sell-account',
  'buy-browse',
];

interface SentListing {
  idempotencyKey: string;
  options: { operationMode: string };
}

interface ToolAnswer {
  isError?: boolean;
  content: { text: string }[];
}

type SendMcpRequest = (
  method: string,
  fields: Record<string, unknown>,
) => Promise<unknown>;

/** Connects to a server that keeps its checked listings between calls. */
async function connectSeller(
  isReadOnly = false,
  familyNames: string[] | null = null,
): Promise<SendMcpRequest> {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new EbayClient({
    clientId: 'client-id',
    clientSecret: 'client-secret',
    site: 'sandbox',
    refreshToken: 'refresh-token',
    marketplaceId: 'EBAY_US',
    contentLanguage: 'en-US',
    buyerLocation: null,
  });
  const server = createEbayMcpServer(client, {
    toolFamilies: pickToolFamilies(familyNames),
    isReadOnly,
  });

  await server.connect(serverSide);
  await clientSide.start();

  let lastRequestId = 0;

  async function sendMcpRequest(
    method: string,
    fields: Record<string, unknown>,
  ): Promise<unknown> {
    lastRequestId += 1;

    const replyArrived = new Promise<JSONRPCMessage>(
      function waitForReply(resolveReply) {
        clientSide.onmessage = resolveReply;
      },
    );

    await clientSide.send({
      jsonrpc: '2.0',
      id: lastRequestId,
      method,
      params: fields,
    });

    return replyArrived;
  }

  await sendMcpRequest('initialize', {
    protocolVersion: LATEST_PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: 'test', version: '1.0.0' },
  });
  await clientSide.send({
    jsonrpc: '2.0',
    method: 'notifications/initialized',
  });

  return sendMcpRequest;
}

/** Answers each eBay listing call with the next reply, and keeps every listing sent. */
function stubEbayListingReplies(ebayReplies: unknown[]): SentListing[] {
  const sentListings: SentListing[] = [];
  const remainingReplies = [...ebayReplies];

  async function replyToFetch(
    requestUrl: RequestInfo | URL,
    fetchSettings?: RequestInit,
  ): Promise<Response> {
    const request = new Request(requestUrl, fetchSettings);

    if (request.url.endsWith('/identity/v1/oauth2/token')) {
      return Response.json({ access_token: 'user-token', expires_in: 7200 });
    }

    const { variables } = (await request.json()) as {
      variables: { input: SentListing };
    };
    sentListings.push(variables.input);

    return Response.json(remainingReplies.shift());
  }

  vi.stubGlobal('fetch', replyToFetch);
  return sentListings;
}

async function callTool(
  sendMcpRequest: SendMcpRequest,
  toolName: string,
  toolArguments: Record<string, unknown>,
): Promise<ToolAnswer> {
  const callReply = (await sendMcpRequest('tools/call', {
    name: toolName,
    arguments: toolArguments,
  })) as { result: ToolAnswer };

  return callReply.result;
}

async function checkWatchListing(
  sendMcpRequest: SendMcpRequest,
): Promise<string> {
  const checkAnswer = await callTool(sendMcpRequest, 'ebay_check_new_listing', {
    listing: WATCH_LISTING,
  });
  const { publishKey } = JSON.parse(checkAnswer.content[0]?.text ?? '') as {
    publishKey: string;
  };

  return publishKey;
}

describe('photo to listing', function describePhotoToListing() {
  afterEach(function restoreGlobalsAfterListing() {
    vi.unstubAllGlobals();
  });

  test('checking a listing never publishes it, even when the listing asks to', async function checksListingWithoutPublishing() {
    const sentListings = stubEbayListingReplies([ACCEPTED_CHECK]);
    const sendMcpRequest = await connectSeller();

    await callTool(sendMcpRequest, 'ebay_check_new_listing', {
      listing: { ...WATCH_LISTING, options: { operationMode: 'EXECUTE' } },
    });

    const sentModes = sentListings.map(function pickMode(sentListing) {
      return sentListing.options.operationMode;
    });
    expect(sentModes).toEqual(['VALIDATE']);
  });

  test('a listing eBay refuses cannot be published and says what to fix', async function blocksPublishingRefusedListing() {
    stubEbayListingReplies([REFUSED_CHECK]);
    const sendMcpRequest = await connectSeller();

    const checkAnswer = await callTool(
      sendMcpRequest,
      'ebay_check_new_listing',
      { listing: WATCH_LISTING },
    );

    expect(checkAnswer.content[0]?.text).toContain('Brand is missing');
    expect(checkAnswer.content[0]?.text).not.toContain('publishKey');
  });

  test('publishes exactly the listing that was checked', async function publishesExactlyCheckedListing() {
    const sentListings = stubEbayListingReplies([
      ACCEPTED_CHECK,
      PUBLISHED_LISTING,
    ]);
    const sendMcpRequest = await connectSeller();
    const publishKey = await checkWatchListing(sendMcpRequest);

    const publishAnswer = await callTool(
      sendMcpRequest,
      'ebay_publish_checked_listing',
      { publishKey },
    );

    expect(sentListings[1]).toEqual({
      ...WATCH_LISTING,
      idempotencyKey: publishKey,
      options: { operationMode: 'EXECUTE' },
    });
    expect(publishAnswer.content[0]?.text).toContain('110587051479');
  });

  test('refuses to publish a listing that was never checked', async function refusesPublishingUncheckedListing() {
    const sentListings = stubEbayListingReplies([PUBLISHED_LISTING]);
    const sendMcpRequest = await connectSeller();

    const publishAnswer = await callTool(
      sendMcpRequest,
      'ebay_publish_checked_listing',
      { publishKey: 'made-up-key' },
    );

    expect(publishAnswer.isError).toBe(true);
    expect(sentListings).toHaveLength(0);
  });

  test.each([
    ['accepted', ACCEPTED_CHECK],
    ['refused', REFUSED_CHECK],
  ])('an earlier version cannot be published after a new check is %s', async function blocksEarlierVersionAfterNewCheck(_outcome, newCheck) {
    const sentListings = stubEbayListingReplies([
      ACCEPTED_CHECK,
      newCheck,
      PUBLISHED_LISTING,
    ]);
    const sendMcpRequest = await connectSeller();
    const earlierPublishKey = await checkWatchListing(sendMcpRequest);
    await checkWatchListing(sendMcpRequest);

    const publishAnswer = await callTool(
      sendMcpRequest,
      'ebay_publish_checked_listing',
      { publishKey: earlierPublishKey },
    );

    expect(publishAnswer.isError).toBe(true);
    expect(sentListings).toHaveLength(2);
  });

  test('publishing again after a failure sends eBay the same key', async function resendsSameKeyAfterFailure() {
    const sentListings = stubEbayListingReplies([
      ACCEPTED_CHECK,
      { errors: [{ message: 'System failure' }] },
      PUBLISHED_LISTING,
    ]);
    const sendMcpRequest = await connectSeller();
    const publishKey = await checkWatchListing(sendMcpRequest);

    await callTool(sendMcpRequest, 'ebay_publish_checked_listing', {
      publishKey,
    });
    await callTool(sendMcpRequest, 'ebay_publish_checked_listing', {
      publishKey,
    });

    const [, failedTry, secondTry] = sentListings;
    expect(secondTry?.idempotencyKey).toBe(failedTry?.idempotencyKey);
  });

  test('a call eBay rejects with HTTP 200 is reported as an error', async function reportsRejectedCallWithOkStatus() {
    stubEbayListingReplies([
      {
        data: { createListing: null },
        errors: [{ message: 'Insufficient permissions' }],
      },
    ]);
    const sendMcpRequest = await connectSeller();

    const checkAnswer = await callTool(
      sendMcpRequest,
      'ebay_check_new_listing',
      { listing: WATCH_LISTING },
    );

    expect(checkAnswer.isError).toBe(true);
    expect(checkAnswer.content[0]?.text).toContain('Insufficient permissions');
  });

  test('an unexpected answer to a listing check is explained in plain words', async function explainsUnexpectedCheckAnswer() {
    stubEbayListingReplies([{ data: { createListing: {} } }]);
    const sendMcpRequest = await connectSeller();

    const checkAnswer = await callTool(
      sendMcpRequest,
      'ebay_check_new_listing',
      { listing: WATCH_LISTING },
    );

    expect(checkAnswer.isError).toBe(true);
    expect(checkAnswer.content[0]?.text).toBe(
      '✖ Invalid input: expected string, received undefined\n  → at __typename',
    );
  });

  test('the photo command names the photo and asks before publishing', async function asksBeforePublishingPhoto() {
    const sendMcpRequest = await connectSeller();

    const promptReply = await sendMcpRequest('prompts/get', {
      name: 'list_item_from_photo',
      arguments: { photoPath: '/photos/watch.jpg' },
    });

    const promptText = JSON.stringify(promptReply);
    expect(promptText).toContain('/photos/watch.jpg');
    expect(promptText).toContain('Publish this listing on eBay?');
  });

  test('the photo command is offered when the families it uses are the only ones loaded', async function offersPhotoCommandWithItsFamilies() {
    const sendMcpRequest = await connectSeller(false, PHOTO_COMMAND_FAMILIES);

    const promptReply = await sendMcpRequest('prompts/get', {
      name: 'list_item_from_photo',
      arguments: { photoPath: '/photos/watch.jpg' },
    });

    expect(promptReply).toHaveProperty('result');
  });

  test.each(
    PHOTO_COMMAND_FAMILIES,
  )('the photo command is not offered without %s', async function hidesPhotoCommandWithoutFamily(missingFamily) {
    const loadedFamilies = PHOTO_COMMAND_FAMILIES.filter(
      function isStillLoaded(familyName) {
        return familyName != missingFamily;
      },
    );
    const sendMcpRequest = await connectSeller(false, loadedFamilies);

    const promptReply = await sendMcpRequest('prompts/get', {
      name: 'list_item_from_photo',
      arguments: { photoPath: '/photos/watch.jpg' },
    });

    expect(promptReply).toHaveProperty('error');
  });

  test('read-only mode offers no way to publish', async function hidesPublishingInReadOnlyMode() {
    const sendMcpRequest = await connectSeller(true);

    const toolsReply = await sendMcpRequest('tools/list', {});
    const promptReply = await sendMcpRequest('prompts/get', {
      name: 'list_item_from_photo',
      arguments: { photoPath: '/photos/watch.jpg' },
    });

    expect(JSON.stringify(toolsReply)).not.toContain(
      '"ebay_publish_checked_listing"',
    );
    expect(promptReply).toHaveProperty('error');
  });
});
