import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import {
  createSafeFileName,
  saveDownloadedFile,
} from './saved-download-file.js';

describe('createSafeFileName', function describeSafeFileName() {
  test.each([
    ['../../../x.tsv', 'x.tsv'],
    ['..\\..\\x.tsv', 'x.tsv'],
    ['a:b.tsv', 'a_b.tsv'],
    ['re\u0000po\u202Ert.tsv', 'report.tsv'],
    ['NUL.tsv', '_NUL.tsv'],
    ['com1', '_com1'],
    ['console.tsv', 'console.tsv'],
    ['report.tsv. ', 'report.tsv'],
    ['a*?"<>|b.tsv', 'a______b.tsv'],
    ['lpt9.old.tsv', '_lpt9.old.tsv'],
    ['COM.tsv', 'COM.tsv'],
    ['COM10.tsv', 'COM10.tsv'],
    ['COMA.tsv', 'COMA.tsv'],
  ])('turns %j into %j', function turnsNameIntoSafeName(suggestedFileName, safeFileName) {
    expect(createSafeFileName(suggestedFileName)).toBe(safeFileName);
  });

  test.each([
    [''],
    ['..'],
    ['...'],
    ['.'],
    ['folder/'],
    ['\u202E'],
  ])('finds no usable name in %j', function findsNoUsableName(suggestedFileName) {
    expect(createSafeFileName(suggestedFileName)).toBeNull();
  });

  test('cuts a long name and keeps its extension', function cutsLongNameKeepingExtension() {
    const safeFileName = createSafeFileName(`${'a'.repeat(300)}.tsv`);

    expect(safeFileName).toBe(`${'a'.repeat(196)}.tsv`);
  });
});

describe('saveDownloadedFile', function describeSavingDownload() {
  let downloadFolder = '';

  beforeEach(async function createDownloadFolder() {
    const testFolder = await mkdtemp(path.join(os.tmpdir(), 'ebay-download-'));
    downloadFolder = path.join(testFolder, 'downloads');
  });

  afterEach(async function removeDownloadFolder() {
    await rm(path.dirname(downloadFolder), { recursive: true, force: true });
  });

  test('saves under the fallback name when the suggested one is unusable', async function savesUnderFallbackName() {
    const savedPath = await saveDownloadedFile({
      downloadFolder,
      suggestedFileName: '..',
      fallbackFileName: 'report.tsv',
      fileBytes: Buffer.from('rows'),
    });

    expect(savedPath).toBe(path.join(downloadFolder, 'report.tsv'));
    expect(await readFile(savedPath, 'utf8')).toBe('rows');
    expect((await stat(savedPath)).mode & 0o777).toBe(0o600);
  });

  test('adds a number instead of replacing a file that is already there', async function numbersDuplicateFileName() {
    await mkdir(downloadFolder, { recursive: true });
    const takenPath = path.join(downloadFolder, 'report.tsv');
    await writeFile(takenPath, 'old');

    const savedPath = await saveDownloadedFile({
      downloadFolder,
      suggestedFileName: 'report.tsv',
      fallbackFileName: 'fallback.tsv',
      fileBytes: Buffer.from('new'),
    });

    expect(savedPath).toBe(path.join(downloadFolder, 'report (1).tsv'));
    expect(await readFile(takenPath, 'utf8')).toBe('old');
    expect(await readFile(savedPath, 'utf8')).toBe('new');
  });

  test('never writes through a link at the name', async function neverWritesThroughLink() {
    await mkdir(downloadFolder, { recursive: true });
    const outsidePath = path.join(path.dirname(downloadFolder), 'outside.txt');
    await writeFile(outsidePath, 'keep');
    await symlink(outsidePath, path.join(downloadFolder, 'report.tsv'));

    const savedPath = await saveDownloadedFile({
      downloadFolder,
      suggestedFileName: 'report.tsv',
      fallbackFileName: 'fallback.tsv',
      fileBytes: Buffer.from('new'),
    });

    expect(savedPath).toBe(path.join(downloadFolder, 'report (1).tsv'));
    expect(await readFile(outsidePath, 'utf8')).toBe('keep');
    expect((await lstat(savedPath)).isSymbolicLink()).toBe(false);
  });

  test('fails when the name and all its numbered copies are taken', async function failsWhenAllNamesTaken() {
    await mkdir(downloadFolder, { recursive: true });

    const takenNames = ['report.tsv'];

    for (let copyNumber = 1; copyNumber <= 99; copyNumber += 1) {
      takenNames.push(`report (${copyNumber}).tsv`);
    }

    await Promise.all(
      takenNames.map(function createTakenFile(takenName) {
        return writeFile(path.join(downloadFolder, takenName), 'old');
      }),
    );

    await expect(
      saveDownloadedFile({
        downloadFolder,
        suggestedFileName: 'report.tsv',
        fallbackFileName: 'x.tsv',
        fileBytes: Buffer.from('new'),
      }),
    ).rejects.toThrow(
      'report.tsv and its numbered copies up to (99) already exist in the download folder',
    );
  });
});
