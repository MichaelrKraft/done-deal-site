// Copy source: src/data/faqs.ts ("Is my data secure?"), shared with src/components/sections/FAQ.tsx.
import Section from '@/components/docs/Section';
import { faqAnswer } from '@/data/faqs';

/** Docs section 11: encryption and data handling. */
export default function Security() {
  return (
    <Section id="security">
      <p>{faqAnswer('Is my data secure?')}</p>
    </Section>
  );
}
