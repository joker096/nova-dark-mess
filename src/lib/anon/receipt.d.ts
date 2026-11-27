export type ReceiptAction = 'create' | 'poll' | 'ack';

export function receiptMessage(action: ReceiptAction, body: unknown): Uint8Array;
export function computeRelayReceipt(secret: string, action: ReceiptAction, body: unknown): string;
export function verifyRelayReceipt(
  secret: string,
  action: ReceiptAction,
  body: unknown,
  receipt: unknown,
): boolean | null;
export function receiptMissing(receipt: unknown): boolean;
