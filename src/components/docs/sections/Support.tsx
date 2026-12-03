// Source: src/app/contact/page.tsx ("Book Your Free Demo", support@done-deal.ai),
// src/lib/pricing.ts ("24/7 Support" in every plan), FAQ.tsx (full FAQ list via src/lib/faqs.ts).
// The FAQ list rendered here is also the source of the page's FAQPage JSON-LD.
import Link from 'next/link';
import { SUPPORT_EMAIL } from '@/components/docs/Callout';
import { faqs } from '@/lib/faqs';

/** Docs: how to reach the team, plus every FAQ answer. */
export default function Support() {
  return (
    <>
      <h3>Contact the team</h3>
      <p>
        Every plan includes 24/7 support. Email{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>, or{' '}
        <Link href="/contact">book your free demo</Link> and we&apos;ll get back to you within 24
        hours.
      </p>
      <h3>Frequently asked questions</h3>
      <dl>
        {faqs.map((faq) => (
          <div key={faq.question} className="mb-5">
            <dt className="font-semibold text-[#2c2420]">{faq.question}</dt>
            <dd className="mt-1">{faq.answer}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
