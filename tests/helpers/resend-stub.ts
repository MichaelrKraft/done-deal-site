// Stands in for the `resend` package under `npm test` (see tests/register.mjs).
// Like the real client, the constructor throws when no API key is available.

export type SentEmail = { from: string; to: string[]; subject: string; html: string; replyTo?: string };
export type ResendError = { name: string; message: string };

export const resendState: {
  sent: SentEmail[];
  error: ResendError | null;
  reset: () => void;
} = {
  sent: [],
  error: null,
  reset() {
    resendState.sent.length = 0;
    resendState.error = null;
  },
};

export class Resend {
  emails = {
    send: async (email: SentEmail) => {
      resendState.sent.push(email);
      return { data: resendState.error ? null : { id: 'test-id' }, error: resendState.error };
    },
  };

  constructor(key?: string) {
    if (!(key ?? process.env.RESEND_API_KEY)) {
      throw new Error('Missing API key. Pass it to the constructor `new Resend("re_123")`');
    }
  }
}
