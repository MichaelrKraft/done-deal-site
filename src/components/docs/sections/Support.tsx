// Source: src/components/sections/Pricing.tsx ("All Plans Include": 24/7 Support, Live Onboarding), src/app/contact/page.tsx (contact form); email is the CONTACT_TO_EMAIL default in src/app/api/contact/route.ts.
import Link from 'next/link';
import { SUPPORT_EMAIL } from '@/components/docs/Callout';

/** Docs "Support & FAQ" section body: how to reach the team and where common answers live. */
export default function Support() {
  return (
    <>
      <p>Every plan includes 24/7 Support and a Live Onboarding session.</p>
      <h3>Contact the team</h3>
      <ul>
        <li>
          Send a message through the <Link href="/contact">contact form</Link>.
        </li>
        <li>
          Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </li>
      </ul>
      <h3>Common questions</h3>
      <ul>
        <li>
          How long does setup take? See <a href="#getting-started">Getting Started</a>.
        </li>
        <li>
          Which transaction types are supported? See <a href="#transactions">Transactions</a>.
        </li>
        <li>
          What happens if a deadline is missed? See <a href="#deadlines">Deadlines &amp; Calendar</a>.
        </li>
        <li>
          Is my data secure? See <a href="#security">Security &amp; Privacy</a>.
        </li>
        <li>
          Is there a free trial? See <a href="#pricing">Pricing</a>.
        </li>
      </ul>
    </>
  );
}
