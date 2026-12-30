import { string } from 'zod';

export const uploadFilePathField = string()
  .min(1)
  .describe(
    'The path of the local file to upload. It must be inside a folder listed in EBAY_MCP_MEDIA_DIRS.',
  );
