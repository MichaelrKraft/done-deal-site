// Source: src/components/sections/FAQ.tsx "What types of transactions does Done Deal support?" and
// "Can I manage multiple transactions at once?" (via docs/faq.ts). Copy verbatim.
import Section, { FaqAnswer } from '@/components/docs/Section';
import { DOCS_FAQ } from '@/components/docs/faq';

/** Docs: supported transaction types. */
export default function Transactions() {
  return (
    <Section id="transactions" title="Transactions">
      <FaqAnswer faq={DOCS_FAQ.types} />
      <FaqAnswer faq={DOCS_FAQ.multiple} />
    </Section>
  );
}
