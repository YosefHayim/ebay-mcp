/** Turns a local file into the bytes an upload call sends. */
import path from 'node:path';

import {
  loadAllowedUploadFile,
  type UploadFileLimits,
} from './allowed-upload-file.js';

export interface FileUpload {
  filePath: string;
  /** The multipart field that holds the file, or null to send the raw bytes. */
  formFieldName: string | null;
  formFields?: Record<string, string>;
  uploadLimits: UploadFileLimits;
}

interface UploadBody {
  requestBytes: Uint8Array<ArrayBuffer>;
  mediaType: string;
}

export async function loadUploadBody(
  fileUpload: FileUpload,
): Promise<UploadBody> {
  const { filePath, formFieldName, formFields, uploadLimits } = fileUpload;
  const fileBytes = await loadAllowedUploadFile(filePath, uploadLimits);

  if (formFieldName == null) {
    return { requestBytes: fileBytes, mediaType: 'application/octet-stream' };
  }

  const uploadForm = new FormData();

  for (const [fieldName, fieldSetting] of Object.entries(formFields ?? {})) {
    uploadForm.set(fieldName, fieldSetting);
  }

  uploadForm.set(formFieldName, new Blob([fileBytes]), path.basename(filePath));

  // Response turns the form into bytes and picks the multipart boundary.
  const encodedForm = new Response(uploadForm);
  const formBytes = await encodedForm.arrayBuffer();

  return {
    requestBytes: new Uint8Array(formBytes),
    mediaType:
      encodedForm.headers.get('content-type') ?? 'application/octet-stream',
  };
}
