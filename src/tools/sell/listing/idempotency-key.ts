import { randomUUID } from 'node:crypto';

/** eBay wants 32 hexadecimal characters, which is a UUID without its dashes. */
export function createIdempotencyKey(): string {
  return randomUUID().replaceAll('-', '');
}
