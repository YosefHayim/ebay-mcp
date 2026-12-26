import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const projectFolder = path.resolve(import.meta.dirname, '..');

interface ListedEnvironmentVariable {
  name: string;
}

async function listSettingNamesInCode(): Promise<Set<string>> {
  const sourceFolder = path.join(projectFolder, 'src');
  const sourceFileNames = await readdir(sourceFolder, { recursive: true });
  const settingNames = new Set<string>();

  const codeFileNames = sourceFileNames.filter(function isCodeFile(fileName) {
    return fileName.endsWith('.ts') && !fileName.endsWith('.test.ts');
  });
  const sourceCodes = await Promise.all(
    codeFileNames.map(function readCodeFile(codeFileName) {
      return readFile(path.join(sourceFolder, codeFileName), 'utf8');
    }),
  );

  for (const sourceCode of sourceCodes) {
    // Only reads through process.env count; EBAY_US and similar are marketplace IDs.
    for (const envRead of sourceCode.matchAll(
      // Matches process.env.EBAY_NAME and the name inside it.
      /process\.env\.(EBAY_[A-Z_]+)/gu,
    )) {
      const [, settingName] = envRead;
      const hasSettingName = settingName != null;

      if (hasSettingName) {
        settingNames.add(settingName);
      }
    }
  }

  return settingNames;
}

describe('server.json', function describeServerJson() {
  test('lists every eBay setting the server reads', async function listsEveryEbaySetting() {
    const serverManifest = JSON.parse(
      await readFile(path.join(projectFolder, 'server.json'), 'utf8'),
    ) as { packages: { environmentVariables: ListedEnvironmentVariable[] }[] };
    const listedNames = serverManifest.packages[0]?.environmentVariables.map(
      function pickVariableName(listedVariable) {
        return listedVariable.name;
      },
    );
    const settingNames = await listSettingNamesInCode();

    expect(settingNames.size).toBeGreaterThan(0);
    expect([...settingNames].sort()).toEqual([...(listedNames ?? [])].sort());
  });
});
