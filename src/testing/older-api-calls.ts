/** The shapes of the tables that say which call each tool of an older eBay API must send. */

export interface TradingCallExample {
  toolName: string;
  toolArguments: Record<string, unknown>;
  /** The eBay call name, such as EndItems. */
  callName: string;
  /** The fields inside <CallNameRequest>, read back from the XML, so every value is text. */
  sentFields: Record<string, unknown>;
}

export interface RestCallExample {
  toolName: string;
  toolArguments: Record<string, unknown>;
  /** The method and full sandbox address, such as GET https://api.sandbox.ebay.com/post-order/v2/return/5. */
  sentCall: string;
  /** The JSON eBay must get, or null when the call sends none. */
  sentDocument: unknown;
}
