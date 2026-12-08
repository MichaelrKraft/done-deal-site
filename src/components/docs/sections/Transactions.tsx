// Copy source: src/data/faqs.ts ("What types of transactions does Done Deal support?",
// "Can I manage multiple transactions at once?"), shared with src/components/sections/FAQ.tsx.
import Section, { SubHeading } from '@/components/docs/Section';
import { faqAnswer } from '@/data/faqs';

/** Docs section 4: buyer-side, seller-side and dual-agency support. */
export default function Transactions() {
  return (
    <Section id="transactions">
      <p>{faqAnswer('What types of transactions does Done Deal support?')}</p>
      <SubHeading>Managing multiple transactions</SubHeading>
      <p>{faqAnswer('Can I manage multiple transactions at once?')}</p>
    </Section>
  );
}
