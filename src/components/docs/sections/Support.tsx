// Source: src/lib/pricing.ts PLAN_INCLUDES ("24/7 Support"), src/app/contact/page.tsx (contact form),
// src/components/sections/faqs.ts (FAQ list), CONTACT_TO_EMAIL default in src/app/api/contact/route.ts.
import Link from 'next/link';
import { faqs } from '@/components/sections/faqs';

/** Docs: how to get help, plus the full FAQ. */
export default function Support() {
  return (
    <>
      <p>All plans include 24/7 support and live onboarding.</p>
      <ul>
        <li>
          Send us a message through the <Link href="/contact">contact form</Link>.
        </li>
        <li>
          Email <a href="mailto:support@leadspot.ai">support@leadspot.ai</a>.
        </li>
      </ul>
      <h3>Frequently asked questions</h3>
      <dl className="space-y-4">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <dt className="font-semibold text-white">{faq.question}</dt>
            <dd className="mt-1">{faq.answer}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
