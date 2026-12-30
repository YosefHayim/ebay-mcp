/** Connects a test to the server the way an AI app does, with a fake eBay that records every call. */
import {
  InMemoryTransport,
  LATEST_PROTOCOL_VERSION,
  type JSONRPCMessage,
} from '@modelcontextprotocol/server';
import { vi } from 'vitest';
import {
  array,
  boolean,
  looseObject,
  number,
  record,
  string,
  unknown,
} from 'zod';

import { EbayClient } from '../ebay/client.js';
import type { EbayCredentials } from '../environment.js';
import { createEbayMcpServer, type ToolSelection } from '../server.js';
import { pickToolFamilies } from '../tools/tool-families.js';

export const credentials: EbayCredentials = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  site: 'sandbox',
  refreshToken: 'refresh-token',
  marketplaceId: 'EBAY_US',
  contentLanguage: 'en-US',
  buyerLocation: null,
};

export const EVERY_DEFAULT_TOOL: ToolSelection = {
  toolFamilies: pickToolFamilies(null),
  isReadOnly: false,
};

/** Every tool this server has, with the families that load only when EBAY_MCP_TOOLS names them. */
export const EVERY_TOOL: ToolSelection = {
  toolFamilies: pickToolFamilies([
    'all',
    'buy-order',
    'buy-offer',
    'buy-order-v1',
    'buy-item-commitment',
    'buy-make-offer',
    'buy-purchase-quote',
    'developer-signing-key',
    'developer-client-registration',
    'older-apis',
    'trading-bidding',
    'trading-tokens',
  ]),
  isReadOnly: false,
};

export interface McpConnection {
  sendMcpRequest: (
    method: string,
    fields: Record<string, unknown>,
  ) => Promise<unknown>;
}

export async function connectToEbayServer(
  toolSelection: ToolSelection = EVERY_DEFAULT_TOOL,
  ebayCredentials: EbayCredentials = credentials,
): Promise<McpConnection> {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const pendingReplies = new Map<
    string | number,
    (reply: JSONRPCMessage) => void
  >();
  let nextRequestId = 1;

  clientSide.onmessage = function deliverReply(reply) {
    const isRequestReply = 'id' in reply;

    if (!isRequestReply) {
      return;
    }

    const replyId = reply.id;
    const hasReplyId = replyId != null;

    if (hasReplyId) {
      pendingReplies.get(replyId)?.(reply);
    }
  };

  const server = createEbayMcpServer(
    new EbayClient(ebayCredentials),
    toolSelection,
  );
  await server.connect(serverSide);
  await clientSide.start();

  async function sendMcpRequest(
    method: string,
    fields: Record<string, unknown>,
  ) {
    const requestId = nextRequestId;
    nextRequestId += 1;

    const replyArrived = new Promise<JSONRPCMessage>(
      function waitForReply(resolveReply) {
        pendingReplies.set(requestId, resolveReply);
      },
    );

    await clientSide.send({
      jsonrpc: '2.0',
      id: requestId,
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

  return { sendMcpRequest };
}

/** Answers every eBay call with this document, and every token call with a token. */
export function stubEbayFetch(ebayDocument: unknown): Request[] {
  const calls: Request[] = [];

  function replyToFetch(
    requestUrl: RequestInfo | URL,
    fetchSettings?: RequestInit,
  ): Promise<Response> {
    const request = new Request(requestUrl, fetchSettings);
    calls.push(request);

    const isTokenCall = request.url.endsWith('/identity/v1/oauth2/token');

    if (isTokenCall) {
      return Promise.resolve(
        Response.json({ access_token: 'user-token', expires_in: 7200 }),
      );
    }

    return Promise.resolve(Response.json(ebayDocument));
  }

  vi.stubGlobal('fetch', replyToFetch);
  return calls;
}

const toolListReply = looseObject({
  result: looseObject({
    tools: array(
      looseObject({
        name: string(),
        description: string(),
        annotations: looseObject({
          readOnlyHint: boolean(),
          destructiveHint: boolean().optional(),
        }),
        inputSchema: looseObject({
          properties: record(
            string(),
            looseObject({
              type: string().optional(),
              description: string().default(''),
              minLength: number().optional(),
              maximum: number().optional(),
              enum: array(unknown()).optional(),
              anyOf: array(unknown()).optional(),
            }),
          ).default({}),
          required: array(string()).default([]),
        }),
      }),
    ),
  }),
});

export async function listTools(connection: McpConnection) {
  const reply = await connection.sendMcpRequest('tools/list', {});

  return toolListReply.parse(reply).result.tools;
}

export function stubTradingFetch(replyXml: string): Request[] {
  const calls: Request[] = [];

  function replyToFetch(
    requestUrl: RequestInfo | URL,
    fetchSettings?: RequestInit,
  ): Promise<Response> {
    const request = new Request(requestUrl, fetchSettings);
    calls.push(request);

    const isTokenCall = request.url.endsWith('/identity/v1/oauth2/token');

    if (isTokenCall) {
      return Promise.resolve(
        Response.json({ access_token: 'user-token', expires_in: 7200 }),
      );
    }

    return Promise.resolve(
      new Response(replyXml, { headers: { 'Content-Type': 'text/xml' } }),
    );
  }

  vi.stubGlobal('fetch', replyToFetch);
  return calls;
}
