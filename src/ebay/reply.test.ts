import { Buffer } from 'node:buffer';
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import {
  fetchEbayReply,
  loadReplyBytes,
  requireSuccessfulReply,
} from './reply.js';

type ReplyWriter = (request: IncomingMessage, reply: ServerResponse) => void;

const SHORT_TIMEOUT_MILLISECONDS = 200;
// Matches the whole failure: the escape and bidi characters gone, and the long reason cut.
const CLEANED_FAILURE_PATTERN =
  /^eBay returned 400 for GetItem: \[2J\]0;ownedBad token x+… \(cut\)$/u;

describe('eBay reply reading', function describeEbayReplyReading() {
  let localServer: Server;
  let serverUrl: URL;
  let writeReply: ReplyWriter;

  beforeEach(async function startReplyServer() {
    localServer = createServer(function answerRequest(request, reply) {
      writeReply(request, reply);
    });

    await new Promise<void>(function startListening(resolveListening) {
      localServer.listen(0, '127.0.0.1', resolveListening);
    });

    const serverAddress = localServer.address() as AddressInfo;
    serverUrl = new URL(`http://127.0.0.1:${serverAddress.port}/`);
  });

  afterEach(async function stopReplyServer() {
    localServer.closeAllConnections();

    await new Promise<void>(function stopListening(resolveStopping) {
      localServer.close(function finishStopping() {
        resolveStopping();
      });
    });
  });

  test('gives up when eBay never answers', async function givesUpWhenEbayNeverAnswers() {
    writeReply = function neverAnswer() {
      // The request stays open until the timeout.
    };

    const pendingReply = fetchEbayReply({
      url: serverUrl,
      fetchSettings: {},
      callName: 'GetItem',
      timeoutMilliseconds: SHORT_TIMEOUT_MILLISECONDS,
    });

    await expect(pendingReply).rejects.toThrow(
      'eBay took too long to answer GetItem',
    );
  });

  test('gives up when eBay stops sending the reply halfway', async function givesUpOnHalfSentReply() {
    writeReply = function sendHalfReply(_request, reply) {
      reply.writeHead(200, { 'Content-Type': 'application/json' });
      reply.write('{"items": [');
    };

    const ebayReply = await fetchEbayReply({
      url: serverUrl,
      fetchSettings: {},
      callName: 'GetItem',
      timeoutMilliseconds: SHORT_TIMEOUT_MILLISECONDS,
    });
    const pendingBytes = loadReplyBytes(ebayReply, 1000, 'GetItem');

    await expect(pendingBytes).rejects.toThrow(
      'eBay took too long to answer GetItem',
    );
  });

  test('refuses a reply whose declared length is over the limit', async function refusesDeclaredOversizedReply() {
    writeReply = function sendLongReply(_request, reply) {
      reply.writeHead(200, { 'Content-Length': '2000' });
      reply.end('a'.repeat(2000));
    };

    const ebayReply = await fetchEbayReply({
      url: serverUrl,
      fetchSettings: {},
      callName: 'GetItem',
      timeoutMilliseconds: 5000,
    });
    const pendingBytes = loadReplyBytes(ebayReply, 1000, 'GetItem');

    await expect(pendingBytes).rejects.toThrow(
      "eBay's reply to GetItem is larger than",
    );
  });

  test('stops reading a reply with no declared length once it passes the limit', async function stopsReadingOversizedReply() {
    writeReply = function sendChunkedReply(_request, reply) {
      reply.writeHead(200);
      reply.write('a'.repeat(800));
      reply.write('a'.repeat(800));
      // The reply is never ended; reading must stop at the limit anyway.
    };

    const ebayReply = await fetchEbayReply({
      url: serverUrl,
      fetchSettings: {},
      callName: 'GetItem',
      timeoutMilliseconds: 5000,
    });
    const pendingBytes = loadReplyBytes(ebayReply, 1000, 'GetItem');

    await expect(pendingBytes).rejects.toThrow(
      "eBay's reply to GetItem is larger than",
    );
  });

  test('refuses a redirect instead of following it', async function refusesRedirect() {
    let requestCount = 0;
    writeReply = function sendRedirect(_request, reply) {
      requestCount += 1;
      reply.writeHead(302, { Location: '/elsewhere' });
      reply.end();
    };

    const pendingReply = fetchEbayReply({
      url: serverUrl,
      fetchSettings: { redirect: 'follow' },
      callName: 'GetItem',
      timeoutMilliseconds: 5000,
    });

    await expect(pendingReply).rejects.toThrow(
      'eBay answered GetItem with a redirect (302), which this server does not follow',
    );
    expect(requestCount).toBe(1);
  });

  test('reads a reply within the limit', async function readsReplyWithinLimit() {
    writeReply = function sendShortReply(_request, reply) {
      reply.writeHead(200);
      reply.end('report');
    };

    const ebayReply = await fetchEbayReply({
      url: serverUrl,
      fetchSettings: {},
      callName: 'GetItem',
      timeoutMilliseconds: 5000,
    });
    const replyBytes = await loadReplyBytes(ebayReply, 1000, 'GetItem');

    expect(Buffer.from(replyBytes).toString('utf8')).toBe('report');
  });

  test('cleans and shortens the reason in a failed reply', async function cleansFailedReplyReason() {
    writeReply = function sendFailedReply(_request, reply) {
      reply.writeHead(400);
      reply.end(
        `\u001B[2J\u001B]0;owned\u0007Bad\u202E token ${'x'.repeat(10_000)}`,
      );
    };

    const ebayReply = await fetchEbayReply({
      url: serverUrl,
      fetchSettings: {},
      callName: 'GetItem',
      timeoutMilliseconds: 5000,
    });
    const pendingCheck = requireSuccessfulReply(ebayReply, 'GetItem');

    await expect(pendingCheck).rejects.toThrow(CLEANED_FAILURE_PATTERN);
  });
});
