import type { ReactNode } from 'react';
import AnimatedSection from '@/components/AnimatedSection';

export default function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-[#e8e2d9] pt-10 first:border-t-0 first:pt-0">
      <AnimatedSection>
        <h2 className="group text-2xl md:text-3xl font-bold text-[#2c2420]">
          <a href={`#${id}`} className="focus-visible:underline">
            {title}
            <span aria-hidden="true" className="ml-2 text-[#007aa8] opacity-0 transition-opacity group-hover:opacity-100">#</span>
          </a>
        </h2>
        <div className="mt-4 space-y-4 leading-relaxed text-[#5a4e44]">{children}</div>
      </AnimatedSection>
    </section>
  );
}
