import { Buffer } from 'node:buffer';
import { createHash, createPrivateKey, sign } from 'node:crypto';

import type { SigningKey } from '../environment.js';

export interface SignedRequest {
  method: string;
  url: URL;
  requestBytes: Uint8Array | null;
}

export interface SignatureHeaders {
  'x-ebay-signature-key': string;
  'Content-Digest'?: string;
  'Signature-Input': string;
  Signature: string;
}

function createContentDigest(requestBytes: Uint8Array | null): string | null {
  const hasRequestBytes = requestBytes != null;

  if (!hasRequestBytes) {
    return null;
  }

  const digest = createHash('sha256').update(requestBytes).digest('base64');
  return `sha-256=:${digest}:`;
}

/**
 * Signs a request the way eBay asks for EU and UK sellers.
 * @see https://developer.ebay.com/develop/guides/digital-signatures-for-apis
 */
export function createSignatureHeaders(
  signingKey: SigningKey,
  signedRequest: SignedRequest,
  signedAtSeconds: number,
): SignatureHeaders {
  const { method, url, requestBytes } = signedRequest;
  const coveredNames: string[] = [];
  const signedLines: string[] = [];
  const contentDigest = createContentDigest(requestBytes);
  const hasContentDigest = contentDigest != null;

  if (hasContentDigest) {
    coveredNames.push('"content-digest"');
    signedLines.push(`"content-digest": ${contentDigest}`);
  }

  coveredNames.push(
    '"x-ebay-signature-key"',
    '"@method"',
    '"@path"',
    '"@authority"',
  );
  signedLines.push(
    `"x-ebay-signature-key": ${signingKey.jwe}`,
    `"@method": ${method.toUpperCase()}`,
    `"@path": ${url.pathname}`,
    `"@authority": ${url.host.toLowerCase()}`,
  );

  const signatureParams = `(${coveredNames.join(' ')});created=${signedAtSeconds}`;
  signedLines.push(`"@signature-params": ${signatureParams}`);

  const privateKey = createPrivateKey({
    key: Buffer.from(signingKey.privateKey, 'base64'),
    format: 'der',
    type: 'pkcs8',
  });
  // Ed25519 hashes on its own; RSA keys sign a SHA-256 hash.
  let hashName: string | null = 'sha256';
  const isEd25519 = privateKey.asymmetricKeyType == 'ed25519';

  if (isEd25519) {
    hashName = null;
  }

  const signatureBase = Buffer.from(signedLines.join('\n'));
  const signature = sign(hashName, signatureBase, privateKey);
  const signatureHeaders: SignatureHeaders = {
    'x-ebay-signature-key': signingKey.jwe,
    'Signature-Input': `sig1=${signatureParams}`,
    Signature: `sig1=:${signature.toString('base64')}:`,
  };

  if (hasContentDigest) {
    signatureHeaders['Content-Digest'] = contentDigest;
  }

  return signatureHeaders;
}
