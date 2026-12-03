import { expect, vi } from 'vitest';

/**
 * Stand-in for the `resend` package. Use as `vi.mock('resend', () => import('../helpers/resend-mock'))`
 * and set `resendSend`'s result per test. Nothing is ever sent.
 */
export type SendPayload = { from: string; to: string[]; replyTo?: string; subject: string; html: string };
export type SendResult = {
  data: { id: string } | null;
  error: { name: string; statusCode: number; message?: string } | null;
};

export const resendSend = vi.fn<(payload: SendPayload) => Promise<SendResult>>();

export class Resend {
  emails = { send: resendSend };
}

/** The payload of the only email sent so far. */
export function sentEmail(): SendPayload {
  expect(resendSend).toHaveBeenCalledTimes(1);
  return resendSend.mock.calls[0][0];
}
