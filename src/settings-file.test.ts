import {
  chmod,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { readCredentials, readRuName } from './environment.js';
import {
  loadSettingsFile,
  findSettingsFilePath,
  saveSettings,
  warnAboutIgnoredFolderSettings,
} from './settings-file.js';

function stubKeys(): void {
  vi.stubEnv('EBAY_CLIENT_ID', 'client-id');
  vi.stubEnv('EBAY_CLIENT_SECRET', 'client-secret');
  vi.stubEnv('EBAY_ENVIRONMENT', 'sandbox');
  vi.stubEnv('EBAY_USER_REFRESH_TOKEN', 'refresh-token');
  vi.stubEnv('EBAY_MARKETPLACE_ID', 'EBAY_US');
  vi.stubEnv('EBAY_CONTENT_LANGUAGE', 'en-US');
}

function pickFileMode(fileMode: number): number {
  return fileMode & 0o777;
}

describe('settings file location', function describeSettingsFileLocation() {
  let workFolder = '';

  beforeEach(async function createSettingsLocationFolder() {
    workFolder = await mkdtemp(path.join(tmpdir(), 'ebay-mcp-'));
  });

  afterEach(async function removeSettingsLocationFolder() {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    await rm(workFolder, { recursive: true, force: true });
  });

  test('uses ~/.ebay-mcp/.env when no file is chosen', function usesDefaultSettingsPath() {
    vi.stubEnv('HOME', workFolder);
    vi.stubEnv('EBAY_MCP_SETTINGS_FILE', undefined);

    expect(findSettingsFilePath()).toBe(
      path.join(workFolder, '.ebay-mcp', '.env'),
    );
  });

  test('uses the full path in EBAY_MCP_SETTINGS_FILE', function usesChosenSettingsPath() {
    const chosenPath = path.join(workFolder, 'ebay.env');
    vi.stubEnv('EBAY_MCP_SETTINGS_FILE', chosenPath);

    expect(findSettingsFilePath()).toBe(chosenPath);
  });

  test('rejects a relative or ~ path in EBAY_MCP_SETTINGS_FILE', function rejectsRelativeSettingsPath() {
    vi.stubEnv('EBAY_MCP_SETTINGS_FILE', '~/ebay.env');

    function pickRelativeSettingsFile(): void {
      findSettingsFilePath();
    }

    expect(pickRelativeSettingsFile).toThrow(
      'EBAY_MCP_SETTINGS_FILE must be a full path',
    );
  });

  test('loads the chosen file', async function loadsChosenFile() {
    const chosenPath = path.join(workFolder, 'ebay.env');
    await writeFile(chosenPath, 'EBAY_RU_NAME=chosen-ru-name\n');
    vi.stubEnv('EBAY_MCP_SETTINGS_FILE', chosenPath);
    vi.stubEnv('EBAY_RU_NAME', undefined);

    loadSettingsFile(chosenPath);

    expect(readRuName()).toBe('chosen-ru-name');
  });

  test('allows a missing default file', function allowsMissingDefaultFile() {
    vi.stubEnv('EBAY_MCP_SETTINGS_FILE', undefined);

    function loadMissingDefaultFile(): void {
      loadSettingsFile(path.join(workFolder, '.ebay-mcp', '.env'));
    }

    expect(loadMissingDefaultFile).not.toThrow();
  });

  test('rejects a chosen file that does not exist', function rejectsMissingChosenFile() {
    const chosenPath = path.join(workFolder, 'missing.env');
    vi.stubEnv('EBAY_MCP_SETTINGS_FILE', chosenPath);

    function loadMissingChosenFile(): void {
      loadSettingsFile(chosenPath);
    }

    expect(loadMissingChosenFile).toThrow(
      `EBAY_MCP_SETTINGS_FILE names ${chosenPath}, which does not exist`,
    );
  });

  test('says on stderr that a .env in the start folder is not read', async function warnsAboutUnreadStartFolderFile() {
    await writeFile(path.join(workFolder, '.env'), 'EBAY_RU_NAME=planted\n');
    vi.spyOn(process, 'cwd').mockReturnValue(workFolder);
    const stderrSpy = vi.spyOn(console, 'error').mockReturnValue();

    warnAboutIgnoredFolderSettings(path.join(workFolder, 'home', '.env'));

    expect(stderrSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        `ebay-mcp does not read ${path.join(workFolder, '.env')}`,
      ),
    );
  });

  test('stays quiet when the start folder .env is the settings file', async function staysQuietForStartFolderSettings() {
    const settingsPath = path.join(workFolder, '.env');
    await writeFile(settingsPath, 'EBAY_RU_NAME=chosen\n');
    vi.spyOn(process, 'cwd').mockReturnValue(workFolder);
    const stderrSpy = vi.spyOn(console, 'error').mockReturnValue();

    warnAboutIgnoredFolderSettings(settingsPath);

    expect(stderrSpy).not.toHaveBeenCalled();
  });
});

describe('saveSettings', function describeSaveSettings() {
  let workFolder = '';
  let settingsPath = '';

  beforeEach(async function createSaveWorkFolder() {
    workFolder = await mkdtemp(path.join(tmpdir(), 'ebay-mcp-'));
    settingsPath = path.join(workFolder, 'test.settings');
  });

  afterEach(async function removeSaveWorkFolder() {
    vi.unstubAllEnvs();
    await rm(workFolder, { recursive: true, force: true });
  });

  test('narrows an existing settings file to the owner only', async function narrowsExistingFileToOwner() {
    await writeFile(settingsPath, 'EBAY_CLIENT_ID=client-id\n', {
      mode: 0o644,
    });
    await chmod(settingsPath, 0o644);

    saveSettings(settingsPath, { EBAY_USER_REFRESH_TOKEN: 'refresh-token' });

    const settingsFileStats = await stat(settingsPath);
    expect(pickFileMode(settingsFileStats.mode)).toBe(0o600);
  });

  test('locks the default settings folder to the owner', async function locksSettingsFolderToOwner() {
    vi.stubEnv('HOME', workFolder);
    const settingsFolder = path.join(workFolder, '.ebay-mcp');
    await mkdir(settingsFolder, { mode: 0o755 });
    await chmod(settingsFolder, 0o755);

    saveSettings(path.join(settingsFolder, '.env'), {
      EBAY_USER_REFRESH_TOKEN: 'refresh-token',
    });

    const settingsFolderStats = await stat(settingsFolder);
    const settingsFileStats = await stat(path.join(settingsFolder, '.env'));
    expect(pickFileMode(settingsFolderStats.mode)).toBe(0o700);
    expect(pickFileMode(settingsFileStats.mode)).toBe(0o600);
  });

  test('keeps the old file whole and leaves no stray file when the save fails', async function keepsOldFileWhenSaveFails() {
    await writeFile(settingsPath, 'EBAY_CLIENT_ID=client-id\n', {
      mode: 0o600,
    });
    vi.stubEnv('EBAY_CLIENT_ID', 'client-id');
    vi.stubEnv('EBAY_CLIENT_SECRET', 'client-secret');
    vi.stubEnv('EBAY_USER_REFRESH_TOKEN', 'old-token');
    await chmod(workFolder, 0o500);

    function saveIntoLockedFolder(): void {
      saveSettings(settingsPath, { EBAY_USER_REFRESH_TOKEN: 'refresh-token' });
    }

    try {
      expect(saveIntoLockedFolder).toThrow();
    } finally {
      await chmod(workFolder, 0o700);
    }

    expect(await readFile(settingsPath, 'utf8')).toBe(
      'EBAY_CLIENT_ID=client-id\n',
    );
    expect(await readdir(workFolder)).toEqual(['test.settings']);
    expect(readCredentials().refreshToken).toBe('old-token');
  });

  test('leaves only the settings file after a save', async function leavesOnlySettingsFile() {
    saveSettings(settingsPath, { EBAY_USER_REFRESH_TOKEN: 'refresh-token' });

    expect(await readdir(workFolder)).toEqual(['test.settings']);
    expect(await readFile(settingsPath, 'utf8')).toBe(
      'EBAY_USER_REFRESH_TOKEN="refresh-token"\n',
    );
  });

  test('refuses to save through a symbolic link', async function refusesSymbolicLinkSave() {
    const linkedPath = path.join(workFolder, 'elsewhere.settings');
    await writeFile(linkedPath, '');
    await symlink(linkedPath, settingsPath);

    function saveThroughLink(): void {
      saveSettings(settingsPath, { EBAY_USER_REFRESH_TOKEN: 'refresh-token' });
    }

    expect(saveThroughLink).toThrow(
      `${settingsPath} is a symbolic link; secrets are saved only to a plain file`,
    );
    expect(await readFile(linkedPath, 'utf8')).toBe('');
  });

  test('replaces a saved line, adds a new one, and keeps the rest', async function replacesAndAddsSettingLines() {
    stubKeys();
    vi.stubEnv('EBAY_USER_REFRESH_TOKEN', undefined);
    vi.stubEnv('EBAY_SIGNING_KEY_JWE', undefined);
    await writeFile(
      settingsPath,
      '# eBay keys\nEBAY_CLIENT_ID=client-id\nEBAY_USER_REFRESH_TOKEN=\n',
    );

    saveSettings(settingsPath, {
      EBAY_USER_REFRESH_TOKEN: 'v^1.1#i^1#r^1',
      EBAY_SIGNING_KEY_JWE: 'jwe',
    });

    expect(await readFile(settingsPath, 'utf8')).toBe(
      '# eBay keys\nEBAY_CLIENT_ID=client-id\nEBAY_USER_REFRESH_TOKEN="v^1.1#i^1#r^1"\nEBAY_SIGNING_KEY_JWE="jwe"\n',
    );
    expect(readCredentials().refreshToken).toBe('v^1.1#i^1#r^1');
  });

  test('saves a token that Node reads back whole', function savesTokenReadBackWhole() {
    stubKeys();
    saveSettings(settingsPath, { EBAY_USER_REFRESH_TOKEN: 'v^1.1#i^1#r^1' });
    vi.stubEnv('EBAY_USER_REFRESH_TOKEN', undefined);
    process.loadEnvFile(settingsPath);

    expect(readCredentials().refreshToken).toBe('v^1.1#i^1#r^1');
  });

  test('rejects a secret with a quote', function rejectsSecretWithQuote() {
    function save(): void {
      saveSettings(settingsPath, { EBAY_SIGNING_KEY_JWE: 'a"b' });
    }

    expect(save).toThrow('EBAY_SIGNING_KEY_JWE cannot be saved');
  });
});
