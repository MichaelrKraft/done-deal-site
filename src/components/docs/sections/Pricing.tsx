// Source: src/lib/pricing.ts (all numbers, features, includes) and src/components/sections/Pricing.tsx (plan copy).
// Overrides the stale "$59/mo add-on" / "$797/yr" in the original docs sprint spec.
import Link from 'next/link';
import {
  ANNUAL_STANDARD,
  ANNUAL_STANDARD_LIMIT,
  ANNUAL_STANDARD_PER_DEAL,
  ANNUAL_UNLIMITED,
  HUMAN_TC,
  PER_TRANSACTION,
  PLAN_FEATURES,
  PLAN_INCLUDES,
  formatUsd,
  signupUrl,
  type PlanId,
} from '@/lib/pricing';

const PLANS: { id: PlanId; name: string; price: string; detail: string }[] = [
  { id: 'pay-per-transaction', name: 'Pay-Per-Transaction', price: `${formatUsd(PER_TRANSACTION)} / transaction`, detail: 'No commitment. Pay only when you close a deal.' },
  { id: 'annual-standard', name: 'Annual Standard', price: `${formatUsd(ANNUAL_STANDARD)} / year`, detail: `Up to ${ANNUAL_STANDARD_LIMIT} transactions` },
  { id: 'annual-unlimited', name: 'Annual Unlimited', price: `${formatUsd(ANNUAL_UNLIMITED)} / year`, detail: 'Unlimited transactions' },
];

/** Docs: plans and prices, read from src/lib/pricing.ts. */
export default function Pricing() {
  return (
    <>
      <p>
        Human TCs charge {formatUsd(HUMAN_TC)}+ per transaction. With Done Deal&apos;s annual plan, your cost drops to just{' '}
        {formatUsd(ANNUAL_STANDARD_PER_DEAL)}/deal.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-white">
              <th className="py-2 pr-4">Plan</th>
              <th className="py-2 pr-4">Price</th>
              <th className="py-2 pr-4">Volume</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {PLANS.map((p) => (
              <tr key={p.id} className="border-b border-white/10">
                <td className="py-2 pr-4 font-semibold text-white">{p.name}</td>
                <td className="py-2 pr-4">{p.price}</td>
                <td className="py-2 pr-4">{p.detail}</td>
                <td className="py-2"><a href={signupUrl(p.id)}>Start free trial</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Every plan includes</h3>
      <ul>
        {[...PLAN_FEATURES, ...PLAN_INCLUDES].map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p>
        Not sure which plan fits? Use the <Link href="/#roi-calculator">ROI calculator on the home page</Link> to see the cheapest plan
        for your yearly deal count.
      </p>
    </>
  );
}
