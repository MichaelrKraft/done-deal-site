import type { ReactNode } from 'react';
import AnimatedSection from '@/components/AnimatedSection';
import { docsToc, type DocsSectionId } from '@/components/docs/tocEntries';

interface SectionProps {
  id: DocsSectionId;
  children: ReactNode;
}

/** A /docs section: anchored H2 (title from the TOC) with a hover link icon, offset below the fixed navbar, fade-in entrance. */
export default function Section({ id, children }: SectionProps) {
  const title = docsToc.find((entry) => entry.id === id)?.title ?? id;

  return (
    <section id={id} className="scroll-mt-24 py-10 border-b border-white/10">
      <AnimatedSection>
        <h2 className="group text-3xl font-bold mb-6">
          {title}
          <a
            href={`#${id}`}
            aria-label={`Link to ${title}`}
            className="ml-2 text-[#00BEFF] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
          >
            #
          </a>
        </h2>
        <div className="space-y-4 text-gray-300 leading-relaxed">{children}</div>
      </AnimatedSection>
    </section>
  );
}

/** H3 sub-topic heading inside a docs section. */
export function SubHeading({ children }: { children: ReactNode }) {
  return <h3 className="text-xl font-semibold text-white pt-4">{children}</h3>;
}

/** Bulleted list of plain strings in docs style. */
export function BulletList({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <span className="text-[#00BEFF] mt-0.5">&#10003;</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
