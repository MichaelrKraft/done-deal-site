// Source: src/components/sections/FAQ.tsx ("Is my data secure?").
import { getFaq } from '@/lib/faqs';

/** Docs: security and data handling. */
export default function Security() {
  return <p>{getFaq('Is my data secure?').answer}</p>;
}
