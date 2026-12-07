/** Where ebay-mcp keeps its settings file, how it loads it, and how it saves secrets to it. */
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

/** The per-user folder that holds the default settings file. */
function pickDefaultSettingsFolder(): string {
  return path.join(homedir(), '.ebay-mcp');
}

/** The settings file: EBAY_MCP_SETTINGS_FILE when set, or ~/.ebay-mcp/.env. */
export function pickSettingsFilePath(): string {
  const chosenSettingsFile = process.env.EBAY_MCP_SETTINGS_FILE ?? '';
  const hasChosenSettingsFile = chosenSettingsFile != '';

  if (!hasChosenSettingsFile) {
    return path.join(pickDefaultSettingsFolder(), '.env');
  }

  const isFullPath = path.isAbsolute(chosenSettingsFile);

  if (!isFullPath) {
    throw new Error(
      `EBAY_MCP_SETTINGS_FILE must be a full path; ~ is not expanded. Got ${chosenSettingsFile}`,
    );
  }

  return chosenSettingsFile;
}

/**
 * Loads the settings file. Values already set win over the file.
 * A missing default file is fine; a missing file named in EBAY_MCP_SETTINGS_FILE is a mistake.
 */
export function loadSettingsFile(settingsFilePath: string): void {
  const hasSettingsFile = existsSync(settingsFilePath);

  if (hasSettingsFile) {
    process.loadEnvFile(settingsFilePath);
    return;
  }

  const hasChosenSettingsFile =
    (process.env.EBAY_MCP_SETTINGS_FILE ?? '') != '';

  if (hasChosenSettingsFile) {
    throw new Error(
      `EBAY_MCP_SETTINGS_FILE names ${settingsFilePath}, which does not exist`,
    );
  }
}

/**
 * Since 4.0.0 a .env in the folder the server starts in is no longer read,
 * because any folder could plant one. This says so on stderr, which is not the MCP channel.
 */
export function warnAboutIgnoredFolderSettings(settingsFilePath: string): void {
  const folderSettingsPath = path.resolve('.env');
  const hasFolderSettings = existsSync(folderSettingsPath);

  if (!hasFolderSettings) {
    return;
  }

  const hasSettingsFile = existsSync(settingsFilePath);

  if (hasSettingsFile) {
    const isSameFile =
      realpathSync(folderSettingsPath) == realpathSync(settingsFilePath);

    if (isSameFile) {
      return;
    }
  }

  console.error(
    `ebay-mcp does not read ${folderSettingsPath}. Settings come from ${settingsFilePath}. Move the file there, or set EBAY_MCP_SETTINGS_FILE to its full path.`,
  );
}

/**
 * Writes each secret as NAME="secret", replacing a line that already sets it.
 * Only the owner may read the file, and only the owner may open the default folder.
 */
export function saveSettings(
  filePath: string,
  secretsByName: Record<string, string>,
): void {
  const settingsFolder = path.dirname(filePath);
  mkdirSync(settingsFolder, { recursive: true, mode: 0o700 });
  const isDefaultSettingsFolder = settingsFolder == pickDefaultSettingsFolder();

  // mkdir leaves an existing folder as it was, so the default folder is locked down here.
  if (isDefaultSettingsFolder) {
    chmodSync(settingsFolder, 0o700);
  }

  const settingsFileStats = lstatSync(filePath, { throwIfNoEntry: false });
  const isSymbolicLink = settingsFileStats?.isSymbolicLink() == true;

  // A link could send the secrets to a file somebody else chose.
  if (isSymbolicLink) {
    throw new Error(
      `${filePath} is a symbolic link; secrets are saved only to a plain file`,
    );
  }

  let settingsLines: string[] = [];
  const hasSettingsFile = settingsFileStats != null;

  if (hasSettingsFile) {
    settingsLines = readFileSync(filePath, 'utf8').trimEnd().split('\n');
  }

  for (const [settingName, secret] of Object.entries(secretsByName)) {
    // A quote or a line break would end the quoted setting early.
    const isUnsafeSecret =
      secret.includes('"') || secret.includes('\r') || secret.includes('\n');

    if (isUnsafeSecret) {
      throw new Error(
        `${settingName} cannot be saved: it has a quote or a line break`,
      );
    }

    const settingLine = `${settingName}="${secret}"`;

    function isSettingLine(line: string): boolean {
      return line.startsWith(`${settingName}=`);
    }

    const settingLineIndex = settingsLines.findIndex(isSettingLine);
    const hasSettingLine = settingLineIndex != -1;

    if (hasSettingLine) {
      settingsLines[settingLineIndex] = settingLine;
    } else {
      settingsLines.push(settingLine);
    }

    process.env[settingName] = secret;
  }

  writeFileSync(filePath, `${settingsLines.join('\n')}\n`, { mode: 0o600 });
  // The mode above only applies to a new file, so an older, wider file is narrowed here.
  chmodSync(filePath, 0o600);
}
