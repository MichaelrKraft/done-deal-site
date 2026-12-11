'use client';
// Client component because it reads shared lists from a 'use client' module.
// Source: src/components/sections/Pricing.tsx. Feature lists are imported from it; the plan names, prices and
// taglines below are hard-coded JSX there, so they are copied here.
// Drift risk: if prices change in sections/Pricing.tsx, update `plans` below too.
import Section from '../Section';
import Callout from '../Callout';
import { planIncludes, sharedFeatures } from '@/components/sections/Pricing';

const plans = [
  {
    name: 'Pay-Per-Transaction',
    price: '$197',
    period: '/ transaction',
    detail: 'No commitment. Pay only when you close a deal.',
    badge: null,
  },
  { name: 'Annual Standard', price: '$997', period: '/ year', detail: 'Up to 10 transactions', badge: 'Most Popular' },
  { name: 'Annual Unlimited', price: '$2,500', period: '/ year', detail: 'Unlimited transactions', badge: 'Best Value' },
] as const;

/** Pricing: mirrors the homepage pricing section exactly. */
export default function Pricing() {
  return (
    <Section id="pricing">
      <p>
        Human TCs charge $400+ per transaction. With Done Deal&apos;s annual plan, your cost drops to just $99/deal.
      </p>

      <div className="my-6 grid gap-4 sm:grid-cols-3">
        {plans.map((plan) => (
          <div key={plan.name} className="rounded-xl border border-[#e8e2d9] bg-white/60 p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#00739d]">{plan.name}</div>
            {plan.badge && <div className="mt-1 text-xs text-[#7a6e63]">{plan.badge}</div>}
            <div className="mt-3">
              <span className="text-3xl font-bold text-[#2c2420]">{plan.price}</span>
              <span className="text-sm text-[#7a6e63]"> {plan.period}</span>
            </div>
            <div className="mt-2 text-sm text-[#5a4e44]">{plan.detail}</div>
          </div>
        ))}
      </div>

      <h3>Pay-Per-Transaction includes</h3>
      <ul>
        <li>Full AI Transaction Coordination</li>
        <li>All Platform Features Included</li>
        <li>No Annual Commitment</li>
      </ul>

      <h3>Annual Standard and Annual Unlimited include</h3>
      <ul>
        {sharedFeatures.map((feature) => (
          <li key={feature}>{feature}</li>
        ))}
      </ul>

      <h3>All plans include</h3>
      <ul>
        {planIncludes.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <Callout variant="info">
        14-day free trial. No credit card required.{' '}
        <a href="https://app.done-deal.info/signup">Start Your Free Trial</a>
      </Callout>
    </Section>
  );
}
