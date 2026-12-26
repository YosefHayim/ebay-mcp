/** One REST tool, the arguments to try it with, and what it must send to eBay. */
export interface RestCallExample {
  toolName: string;
  toolArguments: Record<string, unknown>;
  sentCall: string;
  sentDocument: unknown;
}
