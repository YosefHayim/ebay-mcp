import type { McpServer } from '@modelcontextprotocol/server';
import { boolean, object, string } from 'zod';

import type { EbayClient } from '../../ebay/client.js';
import { createToolReply } from '../tool-reply.js';

const sessionIdField = string()
  .min(1)
  .describe('The session ID that ebay_get_session_id returned.');
const authTokenField = string()
  .min(1)
  .describe(
    "Secret. The older Auth'n'Auth token, as ebay_fetch_token returns it. Never repeat or share it.",
  );

export function registerTradingTokenTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetSessionID.html */
  server.registerTool(
    'ebay_get_session_id',
    {
      description:
        "Returns a session ID that starts eBay's Auth'n'Auth consent flow for your application. Uses the Trading call GetSessionID.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        ruName: string()
          .min(1)
          .describe(
            "The application's RuName (eBay Registered URL) from developer.ebay.com.",
          ),
      }),
    },
    async function getSessionId({ ruName }) {
      const tradingReply = await client.sendTradingCall('GetSessionID', {
        RuName: ruName,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/ConfirmIdentity.html */
  server.registerTool(
    'ebay_confirm_identity',
    {
      description:
        'Returns the user ID of the person who finished the consent flow of a session. Uses the Trading call ConfirmIdentity.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        sessionId: sessionIdField,
      }),
    },
    async function confirmIdentity({ sessionId }) {
      const tradingReply = await client.sendTradingCall('ConfirmIdentity', {
        SessionID: sessionId,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/FetchToken.html */
  server.registerTool(
    'ebay_fetch_token',
    {
      description:
        'Returns a secret sign-in token for a user who finished the consent flow. The reply holds the token itself and stays in this chat; ask the user first and never repeat or share it. Give sessionId, or secretId with username. Uses the Trading call FetchToken.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        sessionId: sessionIdField.optional(),
        secretId: string()
          .optional()
          .describe(
            'The secret ID your application put in the sign-in address. Treat it as a secret.',
          ),
        username: string()
          .optional()
          .describe('The user the secretId belongs to.'),
      }),
    },
    async function fetchToken({ sessionId, secretId, username }) {
      let requesterCredentials: { Username: string } | undefined;

      if (username != null) {
        requesterCredentials = { Username: username };
      }

      const tradingReply = await client.sendTradingCall('FetchToken', {
        RequesterCredentials: requesterCredentials,
        SessionID: sessionId,
        SecretID: secretId,
      });
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/GetTokenStatus.html */
  server.registerTool(
    'ebay_get_token_status',
    {
      description:
        "Returns whether an older Auth'n'Auth token, the kind ebay_fetch_token returns, is still valid and when it expires. It is not for this server's own OAuth sign-in; to sign out of this server, remove its access at eBay, in the account's third-party app access. Uses the Trading call GetTokenStatus.",
      annotations: { readOnlyHint: true },
      inputSchema: object({ authToken: authTokenField }),
    },
    async function getTokenStatus({ authToken }) {
      const tradingReply = await client.sendTradingTokenCall(
        'GetTokenStatus',
        authToken,
      );
      return createToolReply(tradingReply);
    },
  );

  /** @see https://developer.ebay.com/devzone/xml/docs/reference/ebay/RevokeToken.html */
  server.registerTool(
    'ebay_revoke_token',
    {
      description:
        "Revokes an older Auth'n'Auth token, the kind ebay_fetch_token returns, before it expires. It is not for this server's own OAuth sign-in; to sign out of this server, remove its access at eBay, in the account's third-party app access. It cannot be undone; ask the user first. Uses the Trading call RevokeToken.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        authToken: authTokenField,
        unsubscribeNotification: boolean()
          .optional()
          .describe(
            "True also cancels the user's notification subscriptions for this application.",
          ),
      }),
    },
    async function revokeToken({ authToken, unsubscribeNotification }) {
      const tradingReply = await client.sendTradingTokenCall(
        'RevokeToken',
        authToken,
        { UnsubscribeNotification: unsubscribeNotification },
      );
      return createToolReply(tradingReply);
    },
  );
}
