/** Registers an app with eBay over mutual TLS: the caller's own certificate proves who it is, so no token is sent. */
import { readFile } from 'node:fs/promises';
import { request } from 'node:https';
import { text } from 'node:stream/consumers';

import type { EbayCredentials } from '../../environment.js';
import { cleanEbayErrorMessage } from '../error-message.js';
import { CALL_TIMEOUT_MILLISECONDS } from '../reply.js';
import { createEbayUrl } from '../url.js';

const REGISTRATION_PATH = '/developer/registration/v1/client/register';
const CREATED_STATUS = 201;

export interface ClientRegistration {
  /** The app's name, addresses and software statement, in eBay's ClientSettings fields. */
  clientSettings: Record<string, unknown>;
  /** The local file with the eIDAS certificate. */
  certificatePath: string;
  /** The local file with the private key of that certificate. */
  privateKeyPath: string;
}

/** Sends the registration and returns eBay's reply text, or throws eBay's error. */
async function sendRegistration(
  registrationUrl: URL,
  { clientSettings, certificatePath, privateKeyPath }: ClientRegistration,
): Promise<string> {
  const certificate = await readFile(certificatePath);
  const privateKey = await readFile(privateKeyPath);

  return new Promise(function waitForReply(finish, fail) {
    const registrationCall = request(registrationUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cert: certificate,
      key: privateKey,
      signal: AbortSignal.timeout(CALL_TIMEOUT_MILLISECONDS),
    });

    registrationCall.on('error', fail);
    registrationCall.on('response', function readReply(ebayReply) {
      text(ebayReply).then(function checkStatus(replyText) {
        if (ebayReply.statusCode == CREATED_STATUS) {
          finish(replyText);
          return;
        }

        const errorMessage = cleanEbayErrorMessage(replyText);
        fail(
          new Error(
            `eBay returned ${ebayReply.statusCode} for ${REGISTRATION_PATH}: ${errorMessage}`,
          ),
        );
      }, fail);
    });

    registrationCall.end(JSON.stringify(clientSettings));
  });
}

/** @see https://developer.ebay.com/api-docs/developer/client-registration/overview.html */
export async function registerThirdPartyClient(
  site: EbayCredentials['site'],
  clientRegistration: ClientRegistration,
): Promise<unknown> {
  const registrationUrl = createEbayUrl({
    site,
    host: 'tppz',
    endpointPath: REGISTRATION_PATH,
  });
  const replyText = await sendRegistration(registrationUrl, clientRegistration);

  return JSON.parse(replyText);
}
