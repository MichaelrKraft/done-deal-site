import { ReactNode } from 'react';
import AnimatedSection from '@/components/AnimatedSection';
import type { DocsFaq } from '@/components/docs/faq';

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

/**
 * One docs section: anchor id, H2 with a hover anchor link, and a subtle fade-in.
 * scroll-mt-24 (96px) keeps anchored headings clear of the fixed navbar (64-80px).
 */
export default function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} className="scroll-mt-24 py-10 border-b border-white/10 last:border-b-0">
      <AnimatedSection>
        <h2 className="group text-3xl font-bold mb-6 flex items-center gap-2">
          {title}
          <a
            href={`#${id}`}
            aria-label={`Link to ${title}`}
            className="text-[#00BEFF] text-xl opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
          >
            #
          </a>
        </h2>
        <div className="space-y-4 text-gray-300 leading-relaxed">{children}</div>
      </AnimatedSection>
    </section>
  );
}

/** Renders a verbatim FAQ entry as an H3 question plus answer paragraph. */
export function FaqAnswer({ faq }: { faq: DocsFaq }) {
  return (
    <div>
      <h3 className="text-lg font-semibold text-white mb-2">{faq.question}</h3>
      <p>{faq.answer}</p>
    </div>
  );
}

/** Bulleted list in the site's cyan-diamond style (matches Hero value props). */
export function DocsList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <svg className="w-3 h-3 mt-2 flex-shrink-0" viewBox="0 0 24 24" fill="#00BEFF" aria-hidden="true">
            <polygon points="12 2 22 12 12 22 2 12" />
          </svg>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
