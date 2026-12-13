// Source copy: src/lib/faqs.ts ("How long does it take to set up?", "Is there a free trial?"),
// src/components/sections/Pricing.tsx (plan includes: Live Onboarding), src/components/layout/Navbar.tsx (signup URL).
export default function GettingStarted() {
  return (
    <>
      <ol className="list-decimal space-y-3 pl-6">
        <li>
          <strong className="text-[#2c2420]">Start your free trial.</strong>{' '}
          <a href="https://app.done-deal.info/signup" className="font-medium text-[#007aa3] underline">
            Create your account
          </a>
          . We offer a 14-day free trial with full access to all features. No credit card required to get started.
        </li>
        <li>
          <strong className="text-[#2c2420]">Join your live onboarding session.</strong> We configure your
          transaction templates, vendor contacts, and notification preferences with you.
        </li>
        <li>
          <strong className="text-[#2c2420]">Run your first transaction.</strong> Most agents are up and running
          within 24 hours.
        </li>
      </ol>
    </>
  );
}
