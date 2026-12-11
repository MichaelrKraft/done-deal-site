import type { ReactNode } from 'react';
import { SUPPORT_EMAIL } from './tocItems';

type CalloutVariant = 'info' | 'note' | 'warning' | 'placeholder';

interface CalloutProps {
  variant: CalloutVariant;
  /** Placeholder only: what readers should ask support about, e.g. "the vendor system". */
  topic?: string;
  children?: ReactNode;
}

const styles: Record<CalloutVariant, { box: string; tag: string; label: string }> = {
  info: { box: 'border-[#00BEFF]/40 bg-[#00BEFF]/5', tag: 'text-[#00739d]', label: 'Info' },
  note: { box: 'border-[#d4ccc3] bg-[#2c2420]/[0.03]', tag: 'text-[#5a4e44]', label: 'Note' },
  warning: { box: 'border-orange-300 bg-orange-50', tag: 'text-orange-800', label: 'Warning' },
  placeholder: { box: 'border-yellow-300 bg-yellow-50', tag: 'text-yellow-800', label: '✏️ Coming soon' },
};

/** Boxed aside for docs. The placeholder variant renders the standard "being expanded" message. */
export default function Callout({ variant, topic, children }: CalloutProps) {
  const style = styles[variant];

  return (
    <aside className={`my-6 rounded-xl border px-5 py-4 ${style.box}`} role="note">
      <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${style.tag}`}>{style.label}</div>
      <div className="text-[#5a4e44] leading-relaxed">
        {variant === 'placeholder' ? (
          <>
            This section is being expanded. Reach out to{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> for current details on {topic ?? 'this topic'}.
          </>
        ) : (
          children
        )}
      </div>
    </aside>
  );
}
