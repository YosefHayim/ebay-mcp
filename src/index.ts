#!/usr/bin/env node
import process from 'node:process';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { EbayClient } from './ebay/ebay-client.js';
import {
  loadSettingsFile,
  readCredentials,
  readIsReadOnly,
  readSigningKey,
  readToolFamilyNames,
} from './environment.js';
import { createEbayMcpServer, pickToolFamilies } from './server.js';
import { checkHealth, signIn } from './setup-commands.js';

async function main(): Promise<void> {
  loadSettingsFile();
  const credentials = readCredentials();
  const client = new EbayClient(credentials, readSigningKey());
  const commandName = process.argv.at(2);

  switch (commandName) {
    case undefined: {
      // Read both settings before serving, so a bad name fails at startup.
      const toolSelection = {
        toolFamilies: pickToolFamilies(readToolFamilyNames()),
        isReadOnly: readIsReadOnly(),
      };

      function createSessionServer() {
        return createEbayMcpServer(client, toolSelection);
      }

      serveStdio(createSessionServer);
      return;
    }
    // biome-ignore lint/suspicious/noUnnecessaryConditions: biome reads process.argv.at(2) as always undefined; TypeScript types it string | undefined.
    case 'login': {
      await signIn(client, credentials);
      return;
    }
    // biome-ignore lint/suspicious/noUnnecessaryConditions: same false reading of process.argv.at(2) as above.
    case 'check': {
      const isHealthy = await checkHealth(client, credentials);

      if (!isHealthy) {
        process.exitCode = 1;
      }

      return;
    }
    default: {
      throw new Error(
        `Unknown command ${commandName}. Use login, check, or nothing to start the server.`,
      );
    }
  }
}

try {
  await main();
} catch (error) {
  let startupFailure = 'ebay-mcp failed';
  const isError = error instanceof Error;

  if (isError) {
    startupFailure = error.message;
  }

  console.error(startupFailure);
  process.exit(1);
}
