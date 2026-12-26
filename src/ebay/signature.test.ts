import { Buffer } from 'node:buffer';
import { createHash, generateKeyPairSync, verify } from 'node:crypto';
import { describe, expect, test } from 'vitest';
import { createSignatureHeaders } from './signature.js';

const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const signingKey = {
  jwe: 'test-jwe',
  privateKey: privateKey
    .export({ format: 'der', type: 'pkcs8' })
    .toString('base64'),
};
const REFUND_URL = new URL(
  'https://apiz.sandbox.ebay.com/sell/fulfillment/v1/order/1/issue_refund',
);

/** Picks the base64 between the colons in: sig1=:abc=: */
function pickSignature(signatureHeader: string): Buffer {
  const signature = signatureHeader.slice('sig1=:'.length, -':'.length);
  return Buffer.from(signature, 'base64');
}

describe('createSignatureHeaders', function describeSignatureHeaders() {
  test('signs a request with a body, including its digest', function signsRequestWithBodyDigest() {
    const requestBytes = Buffer.from('{"reasonForRefund":"BUYER_CANCEL"}');

    const signatureHeaders = createSignatureHeaders(
      signingKey,
      { method: 'post', url: REFUND_URL, requestBytes },
      1_700_000_000,
    );

    const contentDigest = signatureHeaders['Content-Digest'];
    const signatureParams =
      '("content-digest" "x-ebay-signature-key" "@method" "@path" "@authority");created=1700000000';
    const signatureBase = [
      `"content-digest": ${contentDigest ?? ''}`,
      '"x-ebay-signature-key": test-jwe',
      '"@method": POST',
      '"@path": /sell/fulfillment/v1/order/1/issue_refund',
      '"@authority": apiz.sandbox.ebay.com',
      `"@signature-params": ${signatureParams}`,
    ].join('\n');
    const signature = pickSignature(signatureHeaders.Signature);
    const isSignatureValid = verify(
      null,
      Buffer.from(signatureBase),
      publicKey,
      signature,
    );

    expect(signatureHeaders['x-ebay-signature-key']).toBe('test-jwe');
    const expectedDigest = createHash('sha256')
      .update(requestBytes)
      .digest('base64');
    expect(contentDigest).toBe(`sha-256=:${expectedDigest}:`);
    expect(signatureHeaders['Signature-Input']).toBe(`sig1=${signatureParams}`);
    expect(isSignatureValid).toBe(true);
  });

  test('leaves out the digest when there is no body', function leavesOutDigestWithoutBody() {
    const signatureHeaders = createSignatureHeaders(
      signingKey,
      { method: 'GET', url: REFUND_URL, requestBytes: null },
      1_700_000_000,
    );

    expect(signatureHeaders['Content-Digest']).toBeUndefined();
    expect(signatureHeaders['Signature-Input']).toBe(
      'sig1=("x-ebay-signature-key" "@method" "@path" "@authority");created=1700000000',
    );
  });
});
