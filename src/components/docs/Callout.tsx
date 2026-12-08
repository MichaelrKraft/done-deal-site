import type { ReactNode } from 'react';

const SUPPORT_EMAIL = 'support@leadspot.ai';

type CalloutProps =
  | { variant: 'info' | 'note' | 'warning'; children: ReactNode }
  | { variant: 'placeholder'; topic: string };

const styles = {
  info: { box: 'border-[#00BEFF]/40 bg-[#00BEFF]/5', label: 'Info' },
  note: { box: 'border-white/20 bg-white/5', label: 'Note' },
  warning: { box: 'border-orange-300 bg-orange-50', label: 'Warning' },
};

/** Docs callout box. The placeholder variant marks a section still awaiting authoritative copy and points readers to support. */
export default function Callout(props: CalloutProps) {
  if (props.variant === 'placeholder') {
    return (
      <div className="rounded-xl border border-yellow-300 bg-yellow-50 p-5 text-yellow-900">
        <span className="inline-block rounded-full bg-yellow-200 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider mb-2">
          ✏️ Coming soon
        </span>
        <p>
          This section is being expanded. Reach out to{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold underline">
            {SUPPORT_EMAIL}
          </a>{' '}
          for current details on {props.topic}.
        </p>
      </div>
    );
  }

  const style = styles[props.variant];
  return (
    <div className={`rounded-xl border p-5 ${style.box}`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-[#00BEFF] mb-1">{style.label}</p>
      <div>{props.children}</div>
    </div>
  );
}
