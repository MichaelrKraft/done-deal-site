import { ReactNode } from 'react';

type CalloutVariant = 'info' | 'note' | 'warning' | 'placeholder';

interface CalloutProps {
  variant: CalloutVariant;
  /** Placeholder only: what the reader should ask support about. */
  topic?: string;
  children?: ReactNode;
}

// Yellow/red utilities are not remapped by .theme-light, so they render as written.
const styles: Record<CalloutVariant, { box: string; label: string }> = {
  info: { box: 'border-[#00BEFF]/40 bg-[#00BEFF]/5', label: 'Info' },
  note: { box: 'border-white/10 bg-white/5', label: 'Note' },
  warning: { box: 'border-red-300 bg-red-50 text-red-900', label: 'Warning' },
  placeholder: { box: 'border-yellow-300 bg-yellow-50 text-yellow-900', label: 'Coming soon' },
};

const SUPPORT_EMAIL = 'support@leadspot.ai';

/** Highlighted box for asides. The placeholder variant marks docs that still need owner-approved copy. */
export default function Callout({ variant, topic, children }: CalloutProps) {
  const { box, label } = styles[variant];
  return (
    <div className={`rounded-xl border p-5 ${box}`} role="note">
      <span className="inline-block text-xs font-semibold uppercase tracking-wider mb-2">{label}</span>
      {variant === 'placeholder' && (
        <p>
          This section is being expanded. Reach out to{' '}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-medium">
            {SUPPORT_EMAIL}
          </a>{' '}
          for current details on {topic ?? 'this topic'}.
        </p>
      )}
      {children && <div className={variant === 'placeholder' ? 'mt-2' : ''}>{children}</div>}
    </div>
  );
}
