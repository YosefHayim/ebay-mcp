/** The one way a reply from eBay is checked before the code reads its fields. */
import { prettifyError, type ZodType } from 'zod';

/** Returns eBay's reply with the fields the schema expects, or throws a readable list of what is wrong. */
export function requireEbayReplyShape<Reply>(
  replySchema: ZodType<Reply>,
  ebayReply: unknown,
): Reply {
  const checkedReply = replySchema.safeParse(ebayReply);

  if (!checkedReply.success) {
    throw new Error(prettifyError(checkedReply.error));
  }

  return checkedReply.data;
}
