import { Buffer } from 'node:buffer';
import { EventEmitter } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:https';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { registerThirdPartyClient } from './client-registration.js';

vi.mock('node:https', function mockHttpsModule() {
  return { request: vi.fn() };
});

const clientSettings = {
  client_name: 'Test bank',
  redirect_uris: ['https://bank.example/done'],
};

/** Answers the registration with this status and text, and remembers the JSON that was sent. */
function stubEbayAnswer(statusCode: number, replyText: string): string[] {
  const sentTexts: string[] = [];

  vi.mocked(request).mockImplementation(function answerCall() {
    const registrationCall = new EventEmitter();

    function end(sentText: string): void {
      sentTexts.push(sentText);
      const ebayReply = Object.assign(Readable.from([replyText]), {
        statusCode,
      });
      registrationCall.emit('response', ebayReply);
    }

    return Object.assign(registrationCall, { end }) as unknown as ReturnType<
      typeof request
    >;
  });

  return sentTexts;
}

describe('app registration for a financial provider', function describeAppRegistration() {
  let certificateFolder: string;
  let certificatePath: string;
  let privateKeyPath: string;

  beforeEach(async function createCertificateFolder() {
    certificateFolder = await mkdtemp(path.join(tmpdir(), 'ebay-register-'));
    certificatePath = path.join(certificateFolder, 'certificate.txt');
    privateKeyPath = path.join(certificateFolder, 'private.txt');
    await writeFile(certificatePath, 'made-up certificate');
    await writeFile(privateKeyPath, 'made-up private part');
  });

  afterEach(async function removeCertificateFolder() {
    await rm(certificateFolder, { recursive: true, force: true });
  });

  test("signs in with the provider's own certificate and returns the new app", async function registersAppWithProviderCertificate() {
    const sentTexts = stubEbayAnswer(201, '{"client_id":"new-app"}');

    const newApp = await registerThirdPartyClient('sandbox', {
      clientSettings,
      certificatePath,
      privateKeyPath,
    });

    const [registrationUrl, callSettings] =
      vi.mocked(request).mock.lastCall ?? [];
    expect(String(registrationUrl)).toBe(
      'https://tppz.sandbox.ebay.com/developer/registration/v1/client/register',
    );
    expect(callSettings).toMatchObject({
      method: 'POST',
      cert: Buffer.from('made-up certificate'),
      key: Buffer.from('made-up private part'),
    });
    expect(sentTexts).toEqual([JSON.stringify(clientSettings)]);
    expect(newApp).toEqual({ client_id: 'new-app' });
  });

  test("shows eBay's reason when it refuses the registration", async function showsRefusedRegistrationReason() {
    stubEbayAnswer(400, '{"error":"invalid_redirect_uri"}');

    const registration = registerThirdPartyClient('sandbox', {
      clientSettings,
      certificatePath,
      privateKeyPath,
    });

    await expect(registration).rejects.toThrow('invalid_redirect_uri');
  });
});
