// Source: src/components/sections/FAQ.tsx ("How long does it take to set up?", "Is there a free trial?"),
// src/components/sections/Pricing.tsx ("All Plans Include: Live Onboarding"),
// src/components/sections/HowItWorks.tsx (AI tracks milestones from contract to close),
// src/components/layout/Navbar.tsx (signup and sign-in URLs).
import Section from '../Section';
import Callout from '../Callout';

/** Getting Started: signup, live onboarding, first 24 hours. */
export default function GettingStarted() {
  return (
    <Section id="getting-started">
      <p>Most agents are up and running within 24 hours.</p>
      <ol>
        <li>
          <strong className="text-[#2c2420]">Start your free trial.</strong> Create an account at{' '}
          <a href="https://app.done-deal.info/signup">app.done-deal.info/signup</a>. The 14-day free trial includes full
          access to all features, and no credit card is required to get started.
        </li>
        <li>
          <strong className="text-[#2c2420]">Join your live onboarding session.</strong> We configure your transaction
          templates, vendor contacts, and notification preferences with you.
        </li>
        <li>
          <strong className="text-[#2c2420]">Work your first transaction.</strong> Once onboarding is done, sign in at{' '}
          <a href="https://app.done-deal.info/login">app.done-deal.info/login</a> and your AI transaction coordinator
          starts tracking the deal.
        </li>
      </ol>
      <Callout variant="info">Live onboarding is included with every plan. See <a href="#pricing">Pricing</a>.</Callout>
    </Section>
  );
}
