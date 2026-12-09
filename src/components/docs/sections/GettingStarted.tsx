// Source: src/components/sections/faqs.ts ("How long does it take to set up?", "Is there a free trial?"),
// Pricing.tsx / src/lib/pricing.ts (trial length, plan includes, signup URL), Navbar.tsx (sign-in URL).
import { getFaqAnswer } from '@/components/sections/faqs';
import { SIGNUP_URL, TRIAL_DAYS } from '@/lib/pricing';

/** Docs: signup, onboarding and the first 24 hours. */
export default function GettingStarted() {
  return (
    <>
      <ol>
        <li>
          <strong className="text-white">Start your free trial.</strong> {getFaqAnswer('Is there a free trial?')}{' '}
          <a href={SIGNUP_URL}>Start your {TRIAL_DAYS}-day free trial</a>.
        </li>
        <li>
          <strong className="text-white">Live onboarding.</strong> {getFaqAnswer('How long does it take to set up?')}
        </li>
        <li>
          <strong className="text-white">Sign in any time</strong> at{' '}
          <a href="https://app.done-deal.info/login">app.done-deal.info</a>.
        </li>
      </ol>
    </>
  );
}
