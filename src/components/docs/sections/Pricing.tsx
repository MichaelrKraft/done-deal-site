// Source: src/components/sections/Pricing.tsx (header copy) and src/lib/pricing.ts, the same plan
// data the homepage Pricing section renders.
import Link from 'next/link';
import Callout from '@/components/docs/Callout';
import { planIncludes, plans, sharedFeatures } from '@/lib/pricing';

/** Docs: plans and what every plan includes, from the shared pricing data. */
export default function Pricing() {
  return (
    <>
      <p>
        Human TCs charge $400+ per transaction. With Done Deal&apos;s annual plan, your cost drops
        to just $99/deal.
      </p>
      <div className="mb-6 overflow-x-auto rounded-xl border border-[#e8e2d9]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f1ece5] text-[#2c2420]">
            <tr>
              <th scope="col" className="px-4 py-3">Plan</th>
              <th scope="col" className="px-4 py-3">Price</th>
              <th scope="col" className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(plans).map((plan) => (
              <tr key={plan.name} className="border-t border-[#e8e2d9]">
                <th scope="row" className="px-4 py-3 font-semibold text-[#2c2420]">{plan.name}</th>
                <td className="px-4 py-3 md:whitespace-nowrap">
                  {plan.price} / {plan.unit}
                </td>
                <td className="px-4 py-3">{plan.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Annual plan features</h3>
      <ul>
        {sharedFeatures.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <h3>All plans include</h3>
      <ul>
        {planIncludes.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <Callout variant="info">
        See the plans side by side in the <Link href="/#pricing">Pricing section of the homepage</Link>.
      </Callout>
    </>
  );
}
