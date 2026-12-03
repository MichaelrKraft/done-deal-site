import type { ReactNode } from 'react';

/** Public support address, as shown on the /contact page. */
export const SUPPORT_EMAIL = 'support@done-deal.ai';

interface CalloutProps {
  variant: 'info' | 'placeholder';
  /** Placeholder only: what the reader should ask support about. */
  topic?: string;
  children?: ReactNode;
}

/**
 * Highlighted box inside a docs section. `placeholder` marks copy Mike has not supplied yet,
 * so readers can tell it apart from real documentation.
 */
export default function Callout({ variant, topic, children }: CalloutProps) {
  if (variant === 'info') {
    return (
      <aside className="my-6 rounded-xl border border-[#00BEFF]/30 bg-[#00BEFF]/5 p-4 text-[#5a4e44]">
        {children}
      </aside>
    );
  }

  return (
    <aside className="my-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
      <p className="mb-2 inline-block rounded-full bg-amber-200 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider">
        <span aria-hidden="true">✏️ </span>Coming soon
      </p>
      {children}
      <p>
        This section is being expanded. Reach out to{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold underline">
          {SUPPORT_EMAIL}
        </a>{' '}
        for current details on {topic}.
      </p>
    </aside>
  );
}
