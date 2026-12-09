import type { ReactNode } from 'react';

type CalloutVariant = 'info' | 'note' | 'warning' | 'placeholder';

const STYLES: Record<CalloutVariant, { box: string; label: string }> = {
  info: { box: 'border-[#00BEFF]/40 bg-[#00BEFF]/10', label: 'Info' },
  note: { box: 'border-white/20 bg-white/5', label: 'Note' },
  warning: { box: 'border-red-500/40 bg-red-500/10', label: 'Warning' },
  placeholder: { box: 'border-yellow-500/50 bg-yellow-500/10', label: 'Coming soon' },
};

type CalloutProps =
  | { variant: 'placeholder'; topic: string }
  | { variant: Exclude<CalloutVariant, 'placeholder'>; children: ReactNode };

/** Docs callout box. The placeholder variant marks a section that has no sourced copy yet. */
export default function Callout(props: CalloutProps) {
  const style = STYLES[props.variant];
  return (
    <div role="note" className={`rounded-xl border px-5 py-4 text-sm ${style.box}`}>
      <span className="mb-1 inline-block rounded-full bg-black/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
        {style.label}
      </span>
      <div className="text-gray-300">
        {props.variant === 'placeholder' ? (
          <p>
            This section is being expanded. Reach out to{' '}
            <a href="mailto:support@leadspot.ai">support@leadspot.ai</a> for current details on {props.topic}.
          </p>
        ) : (
          props.children
        )}
      </div>
    </div>
  );
}
