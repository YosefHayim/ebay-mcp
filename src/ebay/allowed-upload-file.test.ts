import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadAllowedUploadFile } from './allowed-upload-file.js';

const PICTURE_LIMITS = { fileExtensions: ['.png'], maxFileBytes: 10 };

describe('loadAllowedUploadFile', function describeAllowedUploadFile() {
  let workFolder = '';
  let uploadFolder = '';

  beforeEach(async function createUploadWorkFolder() {
    workFolder = await mkdtemp(path.join(tmpdir(), 'ebay-mcp-upload-'));
    uploadFolder = path.join(workFolder, 'uploads');
    await mkdir(uploadFolder);
    vi.stubEnv('EBAY_MCP_MEDIA_DIRS', uploadFolder);
  });

  afterEach(async function removeUploadWorkFolder() {
    vi.unstubAllEnvs();
    await rm(workFolder, { recursive: true, force: true });
  });

  test('reads an allowed file inside the upload folder', async function readsAllowedFile() {
    const filePath = path.join(uploadFolder, 'shoe.PNG');
    await writeFile(filePath, 'png-bytes');

    const fileBytes = await loadAllowedUploadFile(filePath, PICTURE_LIMITS);

    expect(Buffer.from(fileBytes).toString()).toBe('png-bytes');
  });

  test('refuses every file while EBAY_MCP_MEDIA_DIRS is not set', async function refusesWithoutUploadFolderSetting() {
    vi.stubEnv('EBAY_MCP_MEDIA_DIRS', '');
    const filePath = path.join(uploadFolder, 'shoe.png');
    await writeFile(filePath, 'png');

    await expect(
      loadAllowedUploadFile(filePath, PICTURE_LIMITS),
    ).rejects.toThrow('Uploads are off');
  });

  test('refuses a file outside the upload folder', async function refusesFileOutsideFolder() {
    const filePath = path.join(workFolder, 'secret.png');
    await writeFile(filePath, 'png');

    await expect(
      loadAllowedUploadFile(filePath, PICTURE_LIMITS),
    ).rejects.toThrow('is outside EBAY_MCP_MEDIA_DIRS');
  });

  test('refuses a link inside the folder that points outside it', async function refusesLinkPointingOutside() {
    const outsidePath = path.join(workFolder, 'secret.png');
    const linkPath = path.join(uploadFolder, 'link.png');
    await writeFile(outsidePath, 'png');
    await symlink(outsidePath, linkPath);

    await expect(
      loadAllowedUploadFile(linkPath, PICTURE_LIMITS),
    ).rejects.toThrow('is outside EBAY_MCP_MEDIA_DIRS');
  });

  test('refuses a file type the tool does not send', async function refusesUnsentFileType() {
    const filePath = path.join(uploadFolder, 'notes.txt');
    await writeFile(filePath, 'text');

    await expect(
      loadAllowedUploadFile(filePath, PICTURE_LIMITS),
    ).rejects.toThrow('must be one of: .png');
  });

  test('refuses a file bigger than the limit', async function refusesOversizedFile() {
    const filePath = path.join(uploadFolder, 'big.png');
    await writeFile(filePath, 'more than ten bytes');

    await expect(
      loadAllowedUploadFile(filePath, PICTURE_LIMITS),
    ).rejects.toThrow('is bigger than 10 bytes');
  });
});
