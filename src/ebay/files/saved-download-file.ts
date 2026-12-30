/** Saves a downloaded file under a safe name, never over an existing file or through a link. */
import { Buffer } from 'node:buffer';
import { type FileHandle, mkdir, open, rm } from 'node:fs/promises';
import path from 'node:path';

import {
  type CharacterRange,
  DIGITS,
  removeCharacters,
} from '../../characters.js';

/** Leaves room under the usual 255-byte limit for a " (99)" suffix. */
const MAX_FILE_NAME_BYTES = 200;
/** How many " (n)" names to try once the plain name is taken. */
const MAX_NAME_SUFFIXES = 99;

/** Windows does not allow these in a file name. Slashes are split off before this. */
const UNSAFE_NAME_CHARACTERS = [':', '*', '?', '"', '<', '>', '|'];

const HIDDEN_NAME_CHARACTERS: CharacterRange[] = [
  // Control characters.
  { first: '\u0000', last: '\u001F' },
  { first: '\u007F', last: '\u007F' },
  // Characters that change the text direction, so a name reads differently than it is.
  { first: '\u202A', last: '\u202E' },
  { first: '\u2066', last: '\u2069' },
];

/** On Windows these names open a device instead of a file. */
const WINDOWS_DEVICE_NAMES = ['CON', 'PRN', 'AUX', 'NUL'];
/** These name a device when one digit follows, such as COM1. */
const NUMBERED_WINDOWS_DEVICES = ['COM', 'LPT'];

interface DownloadedFile {
  downloadFolder: string;
  suggestedFileName: string;
  fallbackFileName: string;
  fileBytes: Uint8Array;
}

/** Cuts the name to at most maxBytes of UTF-8 without splitting a character. */
function cutToByteLength(fileName: string, maxBytes: number): string {
  let cutName = '';

  for (const character of fileName) {
    if (Buffer.byteLength(cutName + character, 'utf8') > maxBytes) {
      return cutName;
    }

    cutName += character;
  }

  return cutName;
}

/** Windows drops dots and spaces at the end of a name when it saves. */
function removeTrailingDotsAndSpaces(fileName: string): string {
  let trimmedName = fileName;

  while (trimmedName.endsWith('.') || trimmedName.endsWith(' ')) {
    trimmedName = trimmedName.slice(0, -1);
  }

  return trimmedName;
}

/** True for a Windows device name such as NUL or COM1, alone or before the first dot, in any case. */
function isWindowsDeviceName(fileName: string): boolean {
  const [nameBeforeFirstDot = ''] = fileName.toUpperCase().split('.');

  if (WINDOWS_DEVICE_NAMES.includes(nameBeforeFirstDot)) {
    return true;
  }

  const lastCharacter = nameBeforeFirstDot.slice(-1);
  const nameWithoutLastCharacter = nameBeforeFirstDot.slice(0, -1);

  return (
    NUMBERED_WINDOWS_DEVICES.includes(nameWithoutLastCharacter) &&
    DIGITS.includes(lastCharacter)
  );
}

/** Cuts a long name to the byte limit and keeps its extension. */
function shortenFileName(fileName: string): string {
  if (Buffer.byteLength(fileName, 'utf8') <= MAX_FILE_NAME_BYTES) {
    return fileName;
  }

  const { name: nameStem, ext: extension } = path.parse(fileName);
  const maxStemBytes =
    MAX_FILE_NAME_BYTES - Buffer.byteLength(extension, 'utf8');

  return cutToByteLength(nameStem, maxStemBytes) + extension;
}

/**
 * The last part of the suggested name, with hidden and unsafe characters taken out and cut to a safe length.
 * Returns null when nothing usable is left.
 */
export function createSafeFileName(suggestedFileName: string): string | null {
  const nameParts = suggestedFileName.replaceAll('\\', '/').split('/');
  const lastNamePart = nameParts.at(-1) ?? '';
  let cleanedName = removeCharacters(lastNamePart, HIDDEN_NAME_CHARACTERS);

  for (const unsafeCharacter of UNSAFE_NAME_CHARACTERS) {
    cleanedName = cleanedName.replaceAll(unsafeCharacter, '_');
  }

  cleanedName = removeTrailingDotsAndSpaces(cleanedName.trim());

  if (isWindowsDeviceName(cleanedName)) {
    // On Windows, NUL.tsv opens the NUL device instead of a file, so the bytes would be lost.
    cleanedName = `_${cleanedName}`;
  }

  const safeName = shortenFileName(cleanedName);

  if (safeName == '' || safeName == '.' || safeName == '..') {
    return null;
  }

  return safeName;
}

/** report.tsv, then report (1).tsv, report (2).tsv, and so on. */
function createNumberedFileName(fileName: string, copyNumber: number): string {
  if (copyNumber == 0) {
    return fileName;
  }

  const { name: nameStem, ext: extension } = path.parse(fileName);
  return `${nameStem} (${copyNumber})${extension}`;
}

/** Opens a new file only its owner may read, or returns null when the name is taken. */
async function openNewFile(filePath: string): Promise<FileHandle | null> {
  try {
    // 'wx' refuses a name that exists, so an existing file or a link is never written through.
    return await open(filePath, 'wx', 0o600);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code == 'EEXIST') {
      return null;
    }

    throw error;
  }
}

/** Writes the bytes to a new file in the download folder and returns its path. */
export async function saveDownloadedFile({
  downloadFolder,
  suggestedFileName,
  fallbackFileName,
  fileBytes,
}: DownloadedFile): Promise<string> {
  const fileName =
    createSafeFileName(suggestedFileName) ??
    createSafeFileName(fallbackFileName);

  if (fileName == null) {
    throw new Error('The download has no usable file name');
  }

  await mkdir(downloadFolder, { recursive: true, mode: 0o700 });

  let copyNumber = 0;
  let filePath = path.join(downloadFolder, fileName);
  let newFile = await openNewFile(filePath);

  while (newFile == null && copyNumber < MAX_NAME_SUFFIXES) {
    copyNumber += 1;
    filePath = path.join(
      downloadFolder,
      createNumberedFileName(fileName, copyNumber),
    );
    // biome-ignore lint/performance/noAwaitInLoops: each name is tried only after the one before it is taken.
    newFile = await openNewFile(filePath);
  }

  if (newFile == null) {
    throw new Error(
      `${fileName} and its numbered copies up to (${MAX_NAME_SUFFIXES}) already exist in the download folder`,
    );
  }

  try {
    await newFile.writeFile(fileBytes);
  } catch (error) {
    await newFile.close();
    // A half-written file would look like a whole download.
    await rm(filePath, { force: true });
    throw error;
  }

  await newFile.close();
  return filePath;
}
