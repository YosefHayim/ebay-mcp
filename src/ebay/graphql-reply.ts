/** Reads eBay GraphQL replies, which report a failed call with HTTP 200 and an errors list. */
import { array, looseObject, record, string, unknown } from 'zod';

import { cleanEbayErrorMessage } from './ebay-error-message.js';

export const GRAPHQL_PATH = '/graphql';

const graphqlReplyShape = looseObject({
  data: record(string(), unknown()).nullish(),
  errors: array(looseObject({ message: string() })).nullish(),
});

export interface GraphqlCall {
  /** The eBay query or mutation name, such as createListing. */
  operationName: string;
  query: string;
  input: Record<string, unknown>;
}

export interface GraphqlReply {
  /** What eBay returned for the operation. */
  answer: unknown;
  /** Problems eBay reported next to an answer it still gave. */
  errors: { message: string }[] | null | undefined;
}

/** Returns eBay's answer to one operation, or throws eBay's messages when it gave none. */
export function pickGraphqlReply(
  operationName: string,
  replyDocument: unknown,
): GraphqlReply {
  const { data: answersByOperation, errors } =
    graphqlReplyShape.parse(replyDocument);
  const answer = answersByOperation?.[operationName];

  if (answer == null) {
    const errorMessages = (errors ?? []).map(function pickMessage(error) {
      return error.message;
    });
    const allMessages = cleanEbayErrorMessage(errorMessages.join('; '));

    throw new Error(`eBay gave no answer to ${operationName}: ${allMessages}`);
  }

  return { answer, errors };
}
