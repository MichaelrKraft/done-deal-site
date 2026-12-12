// Source: src/components/sections/FAQ.tsx "Is my data secure?" (via docs/faq.ts). Copy verbatim.
import Section, { FaqAnswer } from '@/components/docs/Section';
import { DOCS_FAQ } from '@/components/docs/faq';

/** Docs: data security and privacy. */
export default function Security() {
  return (
    <Section id="security" title="Security & Privacy">
      <FaqAnswer faq={DOCS_FAQ.security} />
    </Section>
  );
}
