import type { ReactNode } from 'react';
import AnimatedSection from '@/components/AnimatedSection';

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

/** One /docs section: anchorable id, scroll offset for the fixed navbar, hover anchor link, fade-in. */
export default function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-white/10 pt-10 first:border-t-0 first:pt-0">
      <AnimatedSection>
        <h2 className="group mb-4 text-3xl font-bold text-white">
          {title}
          <a
            href={`#${id}`}
            aria-label={`Link to ${title}`}
            className="ml-2 text-[#00BEFF] opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
          >
            #
          </a>
        </h2>
        <div className="space-y-4 text-gray-300 leading-relaxed [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-[#2c2420] [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1 [&_a]:text-[#00BEFF] [&_a]:underline">
          {children}
        </div>
      </AnimatedSection>
    </section>
  );
}
