// Source: src/components/sections/faqs.ts ("Is my data secure?"); links to the /privacy draft.
import Link from 'next/link';
import { getFaqAnswer } from '@/components/sections/faqs';

/** Docs: data security and privacy. */
export default function Security() {
  return (
    <>
      <p>{getFaqAnswer('Is my data secure?')}</p>
      <p>
        For what this website collects when you contact us or sign up, see the <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </>
  );
}
