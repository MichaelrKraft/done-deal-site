// Copy source: support address = CONTACT_TO_EMAIL default in src/app/api/contact/route.ts; contact form = src/app/contact/page.tsx;
// "Live Onboarding" / "24/7 Support" from src/components/sections/Pricing.tsx; FAQ list from src/data/faqs.ts (same data as sections/FAQ.tsx).
import Link from 'next/link';
import Section, { SubHeading } from '@/components/docs/Section';
import { faqs } from '@/data/faqs';

const linkClass = 'text-[#00BEFF] font-semibold hover:underline';

/** Docs section 13: how to reach the team, plus the full FAQ. */
export default function Support() {
  return (
    <Section id="support">
      <SubHeading>Reach the team</SubHeading>
      <ul className="list-disc pl-5 space-y-2">
        <li>
          Send us a message through the{' '}
          <Link href="/contact" className={linkClass}>
            contact form
          </Link>
          .
        </li>
        <li>
          Email{' '}
          <a href="mailto:support@leadspot.ai" className={linkClass}>
            support@leadspot.ai
          </a>
          .
        </li>
        <li>Every plan includes Live Onboarding and 24/7 Support.</li>
      </ul>

      <SubHeading>Frequently asked questions</SubHeading>
      <dl className="space-y-5">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <dt className="font-semibold text-white">{faq.question}</dt>
            <dd className="mt-1">{faq.answer}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
