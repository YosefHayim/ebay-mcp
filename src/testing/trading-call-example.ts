/** One Trading tool, the arguments to try it with, and the XML fields it must send. */
export interface TradingCallExample {
  toolName: string;
  toolArguments: Record<string, unknown>;
  /** The eBay call name, such as EndItems. */
  callName: string;
  /** The fields inside <CallNameRequest>, read back from the XML, so every value is text. */
  sentFields: Record<string, unknown>;
}
