import type { McpServer } from '@modelcontextprotocol/server';
import { looseObject, object, string } from 'zod';

import type { EbayClient } from '../ebay/ebay-client.js';
import type { UploadFileLimits } from '../ebay/allowed-upload-file.js';

const MEDIA_API_PATH = '/commerce/media/v1_beta';

/** @see https://developer.ebay.com/api-docs/commerce/media/resources/image/methods/createImageFromFile lists the types; the 12 MB cap is eBay's picture limit kept from version 2. */
const PICTURE_LIMITS: UploadFileLimits = {
  fileExtensions: [
    '.jpg',
    '.jpeg',
    '.gif',
    '.png',
    '.bmp',
    '.tif',
    '.tiff',
    '.avif',
    '.heic',
    '.webp',
  ],
  maxFileBytes: 12 * 1024 * 1024,
};
/** The video spec names no types or size; MP4 or MOV up to 150 MB is kept from version 2. */
const VIDEO_LIMITS: UploadFileLimits = {
  fileExtensions: ['.mp4', '.mov'],
  maxFileBytes: 150 * 1024 * 1024,
};
/** @see https://developer.ebay.com/api-docs/commerce/media/resources/document/methods/uploadDocument */
const DOCUMENT_LIMITS: UploadFileLimits = {
  fileExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
  maxFileBytes: 10_485_760,
};
/** @see https://developer.ebay.com/api-docs/commerce/media/resources/post_order/methods/uploadPostOrderDocument */
const POST_ORDER_DOCUMENT_LIMITS: UploadFileLimits = {
  fileExtensions: ['.pdf', '.jpg', '.jpeg', '.bmp', '.gif', '.png'],
  maxFileBytes: 5_242_880,
};

function registerImageTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/image/methods/createImageFromUrl */
  server.registerTool(
    'ebay_create_image_from_url',
    {
      description:
        'This method uploads a picture to eBay Picture Services (EPS) from the specified URL.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createImageFromUrlRequest: looseObject({}).describe(
          'eBay CreateImageFromUrlRequest.',
        ),
      }),
    },
    async function createImageFromUrl({ createImageFromUrlRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MEDIA_API_PATH}/image/create_image_from_url`,
        tokenKind: 'user',
        host: 'apim',
        document: createImageFromUrlRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/image/methods/getImage */
  server.registerTool(
    'ebay_get_image',
    {
      description:
        'This method retrieves an EPS image URL and its expiration details for the unique identifier specified in the path parameter image_id.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        imageId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of a created image.',
          ),
      }),
    },
    async function getImage({ imageId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MEDIA_API_PATH}/image/${encodeURIComponent(imageId)}`,
        tokenKind: 'user',
        host: 'apim',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/image/methods/createImageFromFile */
  server.registerTool(
    'ebay_create_image_from_file',
    {
      description:
        'Uploads a local picture file to eBay and returns the Location of the new image.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        filePath: string()
          .min(1)
          .describe(
            'The path of the local file to upload. It must be inside a folder listed in EBAY_MCP_MEDIA_DIRS.',
          ),
      }),
    },
    async function createImageFromFile({ filePath }) {
      const ebayReply = await client.uploadFile(
        {
          method: 'POST',
          path: `${MEDIA_API_PATH}/image/create_image_from_file`,
          tokenKind: 'user',
          host: 'apim',
        },
        { filePath, formFieldName: 'image', uploadLimits: PICTURE_LIMITS },
      );
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerVideoTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/video/methods/createVideo */
  server.registerTool(
    'ebay_create_video',
    {
      description:
        'This method creates a video resource. When using this method, specify the title, size, and classification of the video resource to be created.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createVideoRequest: looseObject({})
          .optional()
          .describe('eBay CreateVideoRequest.'),
      }),
    },
    async function createVideo({ createVideoRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MEDIA_API_PATH}/video`,
        tokenKind: 'user',
        host: 'apim',
        document: createVideoRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/video/methods/getVideo */
  server.registerTool(
    'ebay_get_video',
    {
      description:
        "This method retrieves a video's metadata and content given a specified video ID.",
      annotations: { readOnlyHint: true },
      inputSchema: object({
        videoId: string()
          .min(1)
          .describe('The unique identifier of the video to be retrieved.'),
      }),
    },
    async function getVideo({ videoId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MEDIA_API_PATH}/video/${encodeURIComponent(videoId)}`,
        tokenKind: 'user',
        host: 'apim',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/video/methods/uploadVideo */
  server.registerTool(
    'ebay_upload_video',
    {
      description:
        'Uploads a local video file to a video created with ebay_create_video.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        videoId: string()
          .min(1)
          .describe('The video ID returned by ebay_create_video.'),
        filePath: string()
          .min(1)
          .describe(
            'The path of the local file to upload. It must be inside a folder listed in EBAY_MCP_MEDIA_DIRS.',
          ),
      }),
    },
    async function uploadVideo({ videoId, filePath }) {
      const ebayReply = await client.uploadFile(
        {
          method: 'POST',
          path: `${MEDIA_API_PATH}/video/${encodeURIComponent(videoId)}/upload`,
          tokenKind: 'user',
          host: 'apim',
        },
        { filePath, formFieldName: null, uploadLimits: VIDEO_LIMITS },
      );
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerDocumentTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/document/methods/createDocument */
  server.registerTool(
    'ebay_create_document',
    {
      description:
        'This method stages a document to be uploaded, and requires the type of document to be uploaded, and the language(s) that the document contains.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createDocumentRequest: looseObject({})
          .optional()
          .describe('eBay CreateDocumentRequest.'),
      }),
    },
    async function createDocument({ createDocumentRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MEDIA_API_PATH}/document`,
        tokenKind: 'user',
        document: createDocumentRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/document/methods/createDocumentFromUrl */
  server.registerTool(
    'ebay_create_document_from_url',
    {
      description:
        "This method downloads a document from the provided URL and adds that document to the user's account.",
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        createDocumentFromUrlRequest: looseObject({})
          .optional()
          .describe('eBay CreateDocumentFromUrlRequest.'),
      }),
    },
    async function createDocumentFromUrl({ createDocumentFromUrlRequest }) {
      const ebayReply = await client.sendRequest({
        method: 'POST',
        path: `${MEDIA_API_PATH}/document/create_document_from_url`,
        tokenKind: 'user',
        document: createDocumentFromUrlRequest,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/document/methods/getDocument */
  server.registerTool(
    'ebay_get_document',
    {
      description:
        'This method retrieves the current status and metadata of the specified document.',
      annotations: { readOnlyHint: true },
      inputSchema: object({
        documentId: string()
          .min(1)
          .describe(
            'The unique identifier of the document for which status and metadata is being retrieved.',
          ),
      }),
    },
    async function getDocument({ documentId }) {
      const ebayReply = await client.sendRequest({
        method: 'GET',
        path: `${MEDIA_API_PATH}/document/${encodeURIComponent(documentId)}`,
        tokenKind: 'user',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/document/methods/uploadDocument */
  server.registerTool(
    'ebay_upload_document',
    {
      description:
        'Uploads a local file to a document created with ebay_create_document.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        documentId: string()
          .min(1)
          .describe('The document ID returned by ebay_create_document.'),
        filePath: string()
          .min(1)
          .describe(
            'The path of the local file to upload. It must be inside a folder listed in EBAY_MCP_MEDIA_DIRS.',
          ),
      }),
    },
    async function uploadDocument({ documentId, filePath }) {
      const ebayReply = await client.uploadFile(
        {
          method: 'POST',
          path: `${MEDIA_API_PATH}/document/${encodeURIComponent(documentId)}/upload`,
          tokenKind: 'user',
        },
        { filePath, formFieldName: 'file', uploadLimits: DOCUMENT_LIMITS },
      );
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

function registerPostOrderTools(server: McpServer, client: EbayClient): void {
  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/post_order/methods/removePostOrderDocument */
  server.registerTool(
    'ebay_remove_post_order_document',
    {
      description:
        'This method deletes a previously uploaded document by its document ID.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
      },
      inputSchema: object({
        documentId: string()
          .min(1)
          .describe(
            'This path parameter is the unique identifier of the document associated with the file to be deleted.',
          ),
      }),
    },
    async function removePostOrderDocument({ documentId }) {
      const ebayReply = await client.sendRequest({
        method: 'DELETE',
        path: `${MEDIA_API_PATH}/post_order/document/${encodeURIComponent(documentId)}`,
        tokenKind: 'user',
        host: 'apiz',
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/post_order/methods/downloadPostOrderDocument */
  server.registerTool(
    'ebay_download_post_order_document',
    {
      description:
        'Downloads a post-order document into EBAY_DOWNLOAD_FOLDER and returns the saved file path.',
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
      },
      inputSchema: object({
        documentId: string()
          .min(1)
          .describe('The ID of the post-order document to download.'),
      }),
    },
    async function downloadPostOrderDocument({ documentId }) {
      const savedFilePath = await client.downloadFile(
        {
          method: 'GET',
          path: `${MEDIA_API_PATH}/post_order/document/${encodeURIComponent(documentId)}`,
          tokenKind: 'user',
          host: 'apiz',
        },
        `${documentId}.pdf`,
      );
      return { content: [{ type: 'text', text: savedFilePath }] };
    },
  );

  /** @see https://developer.ebay.com/api-docs/commerce/media/resources/post_order/methods/uploadPostOrderDocument */
  server.registerTool(
    'ebay_upload_post_order_document',
    {
      description:
        'Uploads a local PDF, JPEG, BMP, GIF, or PNG file (up to 5 MB) for a post-order case, such as a return shipping label, and returns the Location of the new document.',
      annotations: { readOnlyHint: false, destructiveHint: true },
      inputSchema: object({
        filePath: string()
          .min(1)
          .describe(
            'The path of the local file to upload. It must be inside a folder listed in EBAY_MCP_MEDIA_DIRS.',
          ),
        documentUsageType: string()
          .min(1)
          .describe(
            'What the document is for, for example RETURN_SHIPPING_LABEL.',
          ),
        entityType: string()
          .min(1)
          .describe('The kind of post-order case, for example RETURNS.'),
        entityId: string().min(1).describe('The ID of the post-order case.'),
      }),
    },
    async function uploadPostOrderDocument({
      filePath,
      documentUsageType,
      entityType,
      entityId,
    }) {
      const ebayReply = await client.uploadFile(
        {
          method: 'POST',
          path: `${MEDIA_API_PATH}/post_order/document`,
          tokenKind: 'user',
          host: 'apiz',
        },
        {
          filePath,
          formFieldName: 'file',
          formFields: { documentUsageType, entityType, entityId },
          uploadLimits: POST_ORDER_DOCUMENT_LIMITS,
        },
      );
      return {
        content: [{ type: 'text', text: JSON.stringify(ebayReply, null, 2) }],
      };
    },
  );
}

export function registerCommerceMediaTools(
  server: McpServer,
  client: EbayClient,
): void {
  registerImageTools(server, client);
  registerVideoTools(server, client);
  registerDocumentTools(server, client);
  registerPostOrderTools(server, client);
}
