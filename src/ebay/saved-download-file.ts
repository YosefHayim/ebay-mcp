/** Saves a downloaded file under a safe name, never over an existing file or through a link. */
import { Buffer } from 'node:buffer';
import { mkdir, open, rm } from 'node:fs/promises';
import path from 'node:path';

/** Leaves room under the usual 255-byte limit for a " (99)" suffix. */
const MAX_FILE_NAME_BYTES = 200;
/** How many " (n)" names to try once the plain name is taken. */
const MAX_NAME_SUFFIXES = 99;

// Matches a character Windows does not allow in a file name (slashes are split off before this).
const UNSAFE_NAME_CHARACTER_PATTERN = /[:*?"<>|]/gu;
// Matches control characters and the bidi controls that make a name read differently than it is.
const HIDDEN_CHARACTER_PATTERN =
  /[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/gu;
// Matches a forward or back slash, the folder separators of any platform.
const FOLDER_SEPARATOR_PATTERN = /[/\\]/u;
// Matches dots and spaces at the end of a name, which Windows drops when it saves.
const TRAILING_DOTS_AND_SPACES_PATTERN = /[. ]+$/u;
// Matches a Windows device name such as NUL or COM1, alone or before the first dot, in any case.
const WINDOWS_DEVICE_NAME_PATTERN =
  /^(?:CON|PRN|AUX|NUL|COM\d|LPT\d)(?:\.|$)/iu;

/** Cuts the name to at most maxBytes of UTF-8 without splitting a character. */
function cutToByteLength(fileName: string, maxBytes: number): string {
  let cutName = '';

  for (const character of fileName) {
    const isOverLimit =
      Buffer.byteLength(cutName + character, 'utf8') > maxBytes;

    if (isOverLimit) {
      break;
    }

    cutName += character;
  }

  return cutName;
}

/**
 * The last part of the suggested name, with hidden and unsafe characters taken out and cut to a safe length.
 * Returns null when nothing usable is left.
 */
export function createSafeFileName(suggestedFileName: string): string | null {
  const nameParts = suggestedFileName.split(FOLDER_SEPARATOR_PATTERN);
  const lastNamePart = nameParts.at(-1) ?? '';
  const trimmedName = lastNamePart
    .replace(HIDDEN_CHARACTER_PATTERN, '')
    .replace(UNSAFE_NAME_CHARACTER_PATTERN, '_')
    .trim()
    .replace(TRAILING_DOTS_AND_SPACES_PATTERN, '');
  const isWindowsDeviceName = WINDOWS_DEVICE_NAME_PATTERN.test(trimmedName);
  let cleanedName = trimmedName;

  if (isWindowsDeviceName) {
    // On Windows, NUL.tsv opens the NUL device instead of a file, so the bytes would be lost.
    cleanedName = `_${trimmedName}`;
  }

  const { name: nameStem, ext: extension } = path.parse(cleanedName);
  let safeName = cleanedName;
  const isTooLong = Buffer.byteLength(safeName, 'utf8') > MAX_FILE_NAME_BYTES;

  if (isTooLong) {
    const stemBytes =
      MAX_FILE_NAME_BYTES - Buffer.byteLength(extension, 'utf8');
    safeName = cutToByteLength(nameStem, stemBytes) + extension;
  }

  const isUnusable = safeName == '' || safeName == '.' || safeName == '..';

  if (isUnusable) {
    return null;
  }

  return safeName;
}

/** report.tsv, then report (1).tsv, report (2).tsv, and so on. */
function createNumberedFileName(fileName: string, copyNumber: number): string {
  const hasCopyNumber = copyNumber > 0;

  if (!hasCopyNumber) {
    return fileName;
  }

  const { name: nameStem, ext: extension } = path.parse(fileName);
  return `${nameStem} (${copyNumber})${extension}`;
}

function isNameTaken(error: unknown): boolean {
  const isError = error instanceof Error;
  return isError && 'code' in error && error.code == 'EEXIST';
}

/**
 * Writes the bytes to a new file in the download folder and returns its path.
 * The file is created only when the name is free ('wx'), so an existing file or a link
 * at that name is never written through; the next " (n)" name is tried instead.
 * Only the owner may read the file.
 */
export async function saveDownloadedFile(
  downloadFolder: string,
  suggestedFileName: string,
  fallbackFileName: string,
  fileBytes: Uint8Array,
): Promise<string> {
  const fileName =
    createSafeFileName(suggestedFileName) ??
    createSafeFileName(fallbackFileName);
  const isFileNameMissing = fileName == null;

  if (isFileNameMissing) {
    throw new Error('The download has no usable file name');
  }

  await mkdir(downloadFolder, { recursive: true, mode: 0o700 });

  for (let copyNumber = 0; copyNumber <= MAX_NAME_SUFFIXES; copyNumber += 1) {
    const filePath = path.join(
      downloadFolder,
      createNumberedFileName(fileName, copyNumber),
    );
    let savedFile: Awaited<ReturnType<typeof open>>;

    try {
      // biome-ignore lint/performance/noAwaitInLoops: each name is tried only after the one before it is taken.
      savedFile = await open(filePath, 'wx', 0o600);
    } catch (error) {
      if (isNameTaken(error)) {
        continue;
      }

      throw error;
    }

    try {
      await savedFile.writeFile(fileBytes);
    } catch (error) {
      await savedFile.close();
      // A half-written file would look like a whole download.
      await rm(filePath, { force: true });
      throw error;
    }

    await savedFile.close();
    return filePath;
  }

  throw new Error(
    `${fileName} and its numbered copies up to (${MAX_NAME_SUFFIXES}) already exist in the download folder`,
  );
}
