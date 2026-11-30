import Link from 'next/link';
import AnimatedSection from '@/components/AnimatedSection';
import PlaceholderCallout from './Callout';
import type { DocSection } from './content';

/** One docs section: anchor id, scroll offset under the fixed navbar, body or placeholder. */
export default function Section({ section }: { section: DocSection }) {
  return (
    <AnimatedSection>
      <section id={section.id} className="scroll-mt-24 py-8 border-b border-white/10">
        <h2 className="text-2xl font-bold mb-4">
          <a href={`#${section.id}`} className="hover:underline">
            {section.title}
          </a>
        </h2>
        {section.placeholder ? (
          <PlaceholderCallout topic={section.title} />
        ) : (
          <div className="space-y-4 text-gray-300 leading-relaxed">
            {section.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {section.link && (
              <Link href={section.link.href} className="inline-block text-[#0099cc] font-semibold underline">
                {section.link.label}
              </Link>
            )}
          </div>
        )}
      </section>
    </AnimatedSection>
  );
}
