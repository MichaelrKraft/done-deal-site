import type { ReactNode } from 'react';
import AnimatedSection from '@/components/AnimatedSection';
import { TOC_ITEMS, type DocSectionId } from './tocItems';

interface SectionProps {
  id: DocSectionId;
  children: ReactNode;
}

/** Shared prose styles for docs body copy (no typography plugin in this repo). */
const prose =
  '[&_p]:text-[#5a4e44] [&_p]:leading-relaxed [&_p]:mb-4 ' +
  '[&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-[#2c2420] [&_h3]:mt-8 [&_h3]:mb-3 ' +
  '[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4 [&_ol]:space-y-2 ' +
  '[&_li]:text-[#5a4e44] [&_li]:leading-relaxed [&_li::marker]:text-[#00BEFF] ' +
  '[&_a]:text-[#00739d] [&_a]:font-medium [&_a]:underline-offset-2 [&_a:hover]:underline';

/**
 * One docs section: anchors the TOC id, offsets the sticky navbar with scroll-margin,
 * shows a "#" permalink on heading hover, and fades in via the site's AnimatedSection.
 */
export default function Section({ id, children }: SectionProps) {
  const title = TOC_ITEMS.find((item) => item.id === id)?.label ?? id;

  return (
    <section id={id} className="scroll-mt-28 border-t border-[#e8e2d9] pt-12 pb-4 first:border-t-0 first:pt-0">
      <AnimatedSection>
        <h2 className="group text-3xl font-bold text-[#2c2420] mb-6">
          {title}
          <a
            href={`#${id}`}
            aria-label={`Link to ${title}`}
            className="ml-2 text-[#00BEFF] opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
          >
            #
          </a>
        </h2>
        <div className={prose}>{children}</div>
      </AnimatedSection>
    </section>
  );
}
