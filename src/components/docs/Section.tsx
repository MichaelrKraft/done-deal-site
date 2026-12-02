import { ReactNode } from 'react';
import AnimatedSection from '@/components/AnimatedSection';

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

// Prose styling for section bodies, so the section files stay plain markup.
const PROSE =
  'space-y-4 leading-relaxed text-gray-300 [&_h3]:pt-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground ' +
  '[&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-6 ' +
  '[&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:decoration-[#00BEFF] [&_a]:decoration-2 [&_a]:underline-offset-2 ' +
  '[&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-[#00BEFF]';

/**
 * Docs section wrapper: an anchored h2 (scroll-margin clears the fixed navbar),
 * a hover/focus anchor link, and the site's subtle AnimatedSection fade-in.
 */
export default function Section({ id, title, children }: SectionProps) {
  return (
    <section aria-labelledby={id} className="border-b border-white/10 py-10 first:pt-0 last:border-b-0">
      <AnimatedSection>
        <h2 id={id} className="group mb-4 scroll-mt-28 text-2xl font-bold text-white md:text-3xl">
          {title}
          <a
            href={`#${id}`}
            aria-label={`Link to ${title}`}
            className="ml-2 text-[#00BEFF] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[#00BEFF]"
          >
            #
          </a>
        </h2>
        <div className={PROSE}>{children}</div>
      </AnimatedSection>
    </section>
  );
}
