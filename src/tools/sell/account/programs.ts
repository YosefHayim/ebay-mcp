import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object } from 'zod';
import type { EbayClient } from '../../../ebay/client.js';
import { createToolReply } from '../../tool-reply.js';
import { ACCOUNT_API_PATH } from './api-path.js';

const PROGRAM_DESCRIPTION =
  'eBay Program, such as {"programType": "SELLING_POLICY_MANAGEMENT"}.';

export function registerProgramTools(
  server: McpServer,
  client: EbayClient,
): void {
  /** @see https://developer.ebay.com/api-docs/sell/account/resources/program/methods/getOptedInPrograms */
  server.registerTool(
    'ebay_get_opted_in_programs',
    {
      description: 'Returns the seller programs the account is opted in to.',
      annotations: { readOnlyHint: true },
      inputSchema: object({}),
    },
    async function getOptedInPrograms() {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${ACCOUNT_API_PATH}/program/get_opted_in_programs`,
        tokenKind: 'user',
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/program/methods/optInToProgram */
  server.registerTool(
    'ebay_opt_in_to_program',
    {
      description:
        'Opts the live account in to a seller program. Can take up to 24 hours; check with ebay_get_opted_in_programs.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        program: looseObject({}).describe(PROGRAM_DESCRIPTION),
      }),
    },
    async function optInToProgram({ program }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/program/opt_in`,
        tokenKind: 'user',
        document: program,
      });
      return createToolReply(ebayReply);
    },
  );

  /** @see https://developer.ebay.com/api-docs/sell/account/resources/program/methods/optOutOfProgram */
  server.registerTool(
    'ebay_opt_out_of_program',
    {
      description:
        'Opts the live account out of a seller program. See current programs with ebay_get_opted_in_programs.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        program: looseObject({}).describe(PROGRAM_DESCRIPTION),
      }),
    },
    async function optOutOfProgram({ program }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${ACCOUNT_API_PATH}/program/opt_out`,
        tokenKind: 'user',
        document: program,
      });
      return createToolReply(ebayReply);
    },
  );
}
