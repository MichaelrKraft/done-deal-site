import type { ReactNode } from 'react';
import AnimatedSection from '@/components/AnimatedSection';

/** One docs section: anchor id, offset for the fixed navbar, hover anchor link, subtle entrance. */
export default function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 mb-16">
      <AnimatedSection>
        <h2 className="group mb-4 text-3xl font-bold text-[#2c2420]">
          {title}
          <a
            href={`#${id}`}
            aria-label={`Link to ${title}`}
            className="ml-2 text-[#007aa3] opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
          >
            #
          </a>
        </h2>
        <div className="space-y-4 leading-relaxed text-[#5a4e44]">{children}</div>
      </AnimatedSection>
    </section>
  );
}
