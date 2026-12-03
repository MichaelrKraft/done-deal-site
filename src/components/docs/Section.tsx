import type { ReactNode } from 'react';
import AnimatedSection from '@/components/AnimatedSection';

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

/**
 * One /docs section: anchor target with navbar-safe scroll offset, H2 with a hover
 * permalink, and the site's standard fade-in.
 */
export default function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-28 border-b border-[#e8e2d9] py-12 last:border-b-0">
      <AnimatedSection className="[&_a]:text-[#007399] [&_a]:underline [&_h3]:mt-8 [&_h3]:mb-3 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-[#2c2420] [&_li]:mb-2 [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 text-[#5a4e44] leading-relaxed">
        <h2 id={`${id}-heading`} className="group mb-6 text-3xl font-bold text-[#2c2420]">
          {title}
          <a
            href={`#${id}`}
            aria-label={`Link to the ${title} section`}
            className="ml-2 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
          >
            #
          </a>
        </h2>
        {children}
      </AnimatedSection>
    </section>
  );
}
