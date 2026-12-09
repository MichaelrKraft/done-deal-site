// Source: src/components/sections/faqs.ts ("What types of transactions does Done Deal support?",
// "Can I manage multiple transactions at once?").
import { getFaqAnswer } from '@/components/sections/faqs';

/** Docs: supported transaction types and managing several at once. */
export default function Transactions() {
  return (
    <>
      <p>{getFaqAnswer('What types of transactions does Done Deal support?')}</p>
      <h3>Multiple transactions</h3>
      <p>{getFaqAnswer('Can I manage multiple transactions at once?')}</p>
    </>
  );
}
