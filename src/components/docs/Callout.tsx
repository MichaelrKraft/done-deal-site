import type { ReactNode } from 'react';

type Variant = 'info' | 'note' | 'warning' | 'placeholder';

const STYLES: Record<Variant, string> = {
  info: 'bg-[#e8f6fc] border-[#00BEFF]',
  note: 'bg-[#f3efe9] border-[#c8bfb0]',
  warning: 'bg-[#fdecea] border-[#d9534f]',
  placeholder: 'bg-[#fff8dc] border-[#e6c84a]',
};

export default function Callout({ variant = 'info', children }: { variant?: Variant; children: ReactNode }) {
  return (
    <aside className={`rounded-lg border-l-4 px-4 py-3 text-[#2c2420] ${STYLES[variant]}`}>
      {variant === 'placeholder' && (
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide">✏️ Coming soon</p>
      )}
      <div className="text-sm leading-relaxed">{children}</div>
    </aside>
  );
}

/** Marks a part of the docs that has no authoritative copy yet. Never fill these with guesses. */
export function ComingSoon({ topic }: { topic: string }) {
  return (
    <Callout variant="placeholder">
      This section is being expanded. Reach out to{' '}
      <a href="mailto:support@leadspot.ai" className="underline">support@leadspot.ai</a> for current details on {topic}.
    </Callout>
  );
}
