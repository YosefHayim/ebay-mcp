import { open, realpath } from 'node:fs/promises';
import path from 'node:path';

import { readUploadFolders } from '../environment.js';

export interface UploadFileLimits {
  /** Lowercase extensions such as .png, or null for any type. */
  fileExtensions: string[] | null;
  maxFileBytes: number | null;
}

function isInsideFolder(folder: string, filePath: string): boolean {
  const pathFromFolder = path.relative(folder, filePath);
  const [firstStep] = pathFromFolder.split(path.sep);
  const leavesFolder = firstStep == '..' || path.isAbsolute(pathFromFolder);

  return !leavesFolder;
}

/** Reads a file an upload tool may send: inside EBAY_MCP_MEDIA_DIRS, of an allowed type, and not too big. */
export async function loadAllowedUploadFile(
  filePath: string,
  uploadLimits: UploadFileLimits,
): Promise<Uint8Array<ArrayBuffer>> {
  const uploadFolders = readUploadFolders();
  const areUploadsOff = uploadFolders.length == 0;

  if (areUploadsOff) {
    throw new Error(
      'Uploads are off. Set EBAY_MCP_MEDIA_DIRS to the folders upload tools may read from.',
    );
  }

  // realpath follows symbolic links, so a link inside an allowed folder cannot reach a file outside it.
  const realFilePath = await realpath(filePath);
  const realUploadFolders = await Promise.all(
    uploadFolders.map(function findRealFolder(uploadFolder) {
      return realpath(uploadFolder);
    }),
  );
  const isInsideUploadFolder = realUploadFolders.some(
    function holdsFile(folder) {
      return isInsideFolder(folder, realFilePath);
    },
  );

  if (!isInsideUploadFolder) {
    throw new Error(`${filePath} is outside EBAY_MCP_MEDIA_DIRS`);
  }

  const { fileExtensions, maxFileBytes } = uploadLimits;
  const fileExtension = path.extname(realFilePath).toLowerCase();
  const isAllowedType =
    fileExtensions == null || fileExtensions.includes(fileExtension);

  if (!isAllowedType) {
    throw new Error(`${filePath} must be one of: ${fileExtensions.join(', ')}`);
  }

  const fileHandle = await open(realFilePath, 'r');

  try {
    const fileStats = await fileHandle.stat();

    if (!fileStats.isFile()) {
      throw new Error(`${filePath} is not a file`);
    }

    const isTooBig = maxFileBytes != null && fileStats.size > maxFileBytes;

    if (isTooBig) {
      throw new Error(
        `${filePath} is bigger than ${String(maxFileBytes)} bytes`,
      );
    }

    return new Uint8Array(await fileHandle.readFile());
  } finally {
    await fileHandle.close();
  }
}
