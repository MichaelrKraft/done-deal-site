import type { ReactNode } from 'react';

type Variant = 'info' | 'note' | 'warning' | 'placeholder';

const STYLES: Record<Variant, string> = {
  info: 'border-[#84c9d1] bg-[#84c9d1]/10',
  note: 'border-[#d4ccc3] bg-[#2c2420]/5',
  warning: 'border-[#d97706] bg-[#d97706]/10',
  placeholder: 'border-[#d4a72c] bg-[#f5d86a]/25',
};

const SUPPORT_EMAIL = 'support@leadspot.ai';

export default function Callout({
  variant = 'info',
  topic,
  children,
}: {
  variant?: Variant;
  /** Placeholder only: what the reader should ask support about. */
  topic?: string;
  children?: ReactNode;
}) {
  return (
    <aside className={`rounded-lg border-l-4 px-4 py-3 text-sm text-[#2c2420] ${STYLES[variant]}`}>
      {variant === 'placeholder' ? (
        <>
          <span className="mb-2 inline-block rounded-full bg-[#d4a72c]/30 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">
            Coming soon
          </span>
          <p>
            This section is being expanded. Reach out to{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-[#007aa3] underline">
              {SUPPORT_EMAIL}
            </a>{' '}
            for current details on {topic ?? 'this topic'}.
          </p>
        </>
      ) : (
        children
      )}
    </aside>
  );
}
