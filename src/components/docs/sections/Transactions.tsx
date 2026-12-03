// Source: src/components/sections/FAQ.tsx ("What types of transactions does Done Deal support?",
// "Can I manage multiple transactions at once?").
import { getFaq } from '@/lib/faqs';

/** Docs: supported transaction types and running several at once. */
export default function Transactions() {
  return (
    <>
      <h3>Buyer-side, seller-side and dual agency</h3>
      <p>{getFaq('What types of transactions does Done Deal support?').answer}</p>
      <h3>Many transactions, one dashboard</h3>
      <p>{getFaq('Can I manage multiple transactions at once?').answer}</p>
    </>
  );
}
