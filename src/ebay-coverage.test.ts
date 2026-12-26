/** Checks that every operation eBay publishes has a tool, and that the tool sends that operation. */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
  vi,
} from 'vitest';
import { array, looseObject, object, record, string, unknown } from 'zod';

import {
  connectToEbayServer,
  EVERY_TOOL,
  type McpConnection,
  stubEbayFetch,
} from './testing/mcp-connection.js';
import {
  createSampleArguments,
  type InputSchema,
} from './testing/sample-arguments.js';
import { describeEbayCall } from './testing/ebay-call-name.js';

const operationsShape = array(
  object({
    /** The call as eBay names it, such as "GET /sell/account/v1/privilege" or "Trading AddItem". */
    ebayCall: string(),
    toolName: string(),
    /** Arguments the made-up ones can't stand in for, such as a real currency code. */
    toolArguments: record(string(), unknown()).optional(),
  }),
);
const toolListShape = looseObject({
  result: looseObject({
    tools: array(looseObject({ name: string(), inputSchema: looseObject({}) })),
  }),
});

// Made from eBay's spec files: https://developer.ebay.com/develop/api/sell/release_notes links each API's file.
const operationsFile = new URL(
  './testing/ebay-operations.json',
  import.meta.url,
);
const operationsText = await readFile(operationsFile, 'utf8');
const EBAY_OPERATIONS = operationsShape.parse(JSON.parse(operationsText));

describe('eBay API coverage', function describeApiCoverage() {
  let connection: McpConnection;
  let fileFolder: string;
  const inputSchemas = new Map<string, InputSchema>();

  beforeAll(async function listEveryTool() {
    connection = await connectToEbayServer(EVERY_TOOL);
    const listReply = await connection.sendMcpRequest('tools/list', {});
    const { tools } = toolListShape.parse(listReply).result;

    for (const tool of tools) {
      inputSchemas.set(tool.name, tool.inputSchema);
    }

    fileFolder = await mkdtemp(path.join(tmpdir(), 'ebay-coverage-'));

    for (const fileName of ['sample.jpg', 'sample.mp4', 'sample.pdf']) {
      await writeFile(path.join(fileFolder, fileName), 'sample');
    }
  });

  afterEach(function restoreStubsAfterCoverageCall() {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  afterAll(async function deleteSampleFiles() {
    await rm(fileFolder, { recursive: true, force: true });
  });

  test.each(
    EBAY_OPERATIONS,
  )('$toolName sends $ebayCall', async function sendsExpectedEbayCall({
    ebayCall,
    toolName,
    toolArguments,
  }) {
    vi.stubEnv('EBAY_MCP_MEDIA_DIRS', fileFolder);
    vi.stubEnv('EBAY_DOWNLOAD_FOLDER', fileFolder);
    const requests = stubEbayFetch({});
    const inputSchema = inputSchemas.get(toolName);

    expect(inputSchema, `${toolName} is not in the server`).toBeDefined();

    const sampleArguments = {
      ...createSampleArguments(inputSchema ?? {}),
      ...toolArguments,
    };

    if (typeof toolArguments?.['filePath'] == 'string') {
      sampleArguments['filePath'] = path.join(
        fileFolder,
        toolArguments['filePath'],
      );
    }

    await connection.sendMcpRequest('tools/call', {
      name: toolName,
      arguments: sampleArguments,
    });

    const sentCalls = await Promise.all(
      requests.map(function nameSentCall(request) {
        return describeEbayCall(request, ebayCall);
      }),
    );
    expect(sentCalls).toContain(ebayCall);
  });
});
