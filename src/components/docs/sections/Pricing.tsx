// Copy source: src/components/sections/Pricing.tsx (plans, prices, feature lists, verbatim).
// pricing copy mirrors src/components/sections/Pricing.tsx; confirm with owner
import Section, { SubHeading, BulletList } from '@/components/docs/Section';
import Callout from '@/components/docs/Callout';

const plans = [
  { name: 'Pay-Per-Transaction', price: '$197 / transaction', detail: 'No commitment. Pay only when you close a deal.' },
  { name: 'Annual Standard (Most Popular)', price: '$997 / year', detail: 'Up to 10 transactions' },
  { name: 'Annual Unlimited (Best Value)', price: '$2,500 / year', detail: 'Unlimited transactions' },
];

const payPerTransactionFeatures = [
  'Full AI Transaction Coordination',
  'All Platform Features Included',
  'No Annual Commitment',
];

const sharedFeatures = [
  'AI Transaction Coordination',
  'Automated Deadline Tracking & Alerts',
  'Email Drafting & Follow-Up Automation',
  'Real-Time Compliance Monitoring',
  'Multi-Transaction Dashboard',
  'Vendor Scheduling & Calendar Sync',
  'Document Management & Scanning',
];

const planIncludes = ['Live Onboarding', '14-Day Free Trial', 'Cancel Anytime', '24/7 Support'];

/** Docs section 12: plans and prices, mirrored from the homepage Pricing section. */
export default function Pricing() {
  return (
    <Section id="pricing">
      <p>
        Half the Cost of a Human TC. All of the Results. Human TCs charge $400+ per transaction. With
        Done Deal&apos;s annual plan, your cost drops to just $99/deal.
      </p>
      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5">
            <tr>
              <th scope="col" className="p-3 font-semibold text-white">Plan</th>
              <th scope="col" className="p-3 font-semibold text-white">Price</th>
              <th scope="col" className="p-3 font-semibold text-white">Details</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((plan) => (
              <tr key={plan.name} className="border-t border-white/10">
                <th scope="row" className="p-3 font-semibold text-white">{plan.name}</th>
                <td className="p-3 text-[#00BEFF] font-semibold whitespace-nowrap">{plan.price}</td>
                <td className="p-3">{plan.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SubHeading>Pay-Per-Transaction includes</SubHeading>
      <BulletList items={payPerTransactionFeatures} />
      <SubHeading>Annual plans include</SubHeading>
      <BulletList items={sharedFeatures} />
      <SubHeading>All plans include</SubHeading>
      <BulletList items={planIncludes} />

      <Callout variant="info">
        14-day free trial. No credit card required.{' '}
        <a href="https://app.done-deal.info/signup" className="text-[#00BEFF] font-semibold hover:underline">
          Start Your Free Trial
        </a>
      </Callout>
    </Section>
  );
}
