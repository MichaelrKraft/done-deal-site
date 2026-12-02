import { ReactNode } from 'react';

type CalloutVariant = 'info' | 'note' | 'warning' | 'placeholder';

// Default support address, matching the CONTACT_TO_EMAIL default in src/app/api/contact/route.ts.
export const SUPPORT_EMAIL = 'support@leadspot.ai';

const VARIANTS: Record<CalloutVariant, { box: string; label: string }> = {
  info: { box: 'border-[#00BEFF]/40 bg-[#00BEFF]/5', label: 'Info' },
  note: { box: 'border-white/20 bg-white/5', label: 'Note' },
  warning: { box: 'border-orange-300 bg-orange-50 text-orange-950', label: 'Warning' },
  placeholder: { box: 'border-yellow-300 bg-yellow-50 text-yellow-950', label: 'Coming soon' },
};

/** Boxed aside for docs sections: info, note, warning, or the yellow "Coming soon" placeholder. */
export default function Callout({ variant = 'info', children }: { variant?: CalloutVariant; children: ReactNode }) {
  const { box, label } = VARIANTS[variant];
  return (
    <aside className={`rounded-xl border px-5 py-4 text-sm leading-relaxed ${box}`}>
      <p className="mb-1 text-xs font-bold uppercase tracking-wider">{label}</p>
      <div>{children}</div>
    </aside>
  );
}

/** Standard placeholder callout for content Mike has not supplied yet. Never fill these with invented facts. */
export function Placeholder({ topic }: { topic: string }) {
  return (
    <Callout variant="placeholder">
      This section is being expanded. Reach out to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> for
      current details on {topic}.
    </Callout>
  );
}
