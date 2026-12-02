// Source: src/components/sections/Pricing.tsx (copied exactly; keep in sync when that file changes).

const sharedFeatures = [
  'AI Transaction Coordination',
  'Automated Deadline Tracking & Alerts',
  'Email Drafting & Follow-Up Automation',
  'Real-Time Compliance Monitoring',
  'Multi-Transaction Dashboard',
  'Vendor Scheduling & Calendar Sync',
  'Document Management & Scanning',
];

const plans = [
  {
    name: 'Pay-Per-Transaction',
    price: '$197',
    unit: '/ transaction',
    detail: 'No commitment. Pay only when you close a deal.',
    badge: null,
    features: ['Full AI Transaction Coordination', 'All Platform Features Included', 'No Annual Commitment'],
  },
  {
    name: 'Annual Standard',
    price: '$997',
    unit: '/ year',
    detail: 'Up to 10 transactions',
    badge: 'Most Popular',
    features: sharedFeatures,
  },
  {
    name: 'Annual Unlimited',
    price: '$2,500',
    unit: '/ year',
    detail: 'Unlimited transactions',
    badge: 'Best Value',
    features: sharedFeatures,
  },
];

/** Docs "Pricing" section body: the three plans exactly as listed on the homepage. */
export default function Pricing() {
  return (
    <>
      <p>
        Half the Cost of a Human TC. All of the Results. Human TCs charge $400+ per transaction. With Done Deal&apos;s
        annual plan, your cost drops to just $99/deal.
      </p>
      <div className="grid gap-4 lg:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`rounded-xl border bg-white/5 p-5 ${plan.badge === 'Most Popular' ? 'border-[#00BEFF]' : 'border-white/10'}`}
          >
            <h3 className="pt-0! text-base!">{plan.name}</h3>
            {plan.badge && (
              <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#00BEFF]">{plan.badge}</p>
            )}
            <p className="mt-3">
              <span className="text-3xl font-bold text-white">{plan.price}</span>{' '}
              <span className="text-gray-400">{plan.unit}</span>
            </p>
            <p className="mb-3 text-sm text-gray-400">{plan.detail}</p>
            <ul className="text-sm">
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <h3>All plans include</h3>
      <p>Live Onboarding, 14-Day Free Trial, Cancel Anytime, and 24/7 Support.</p>
      <p>
        <a href="https://app.done-deal.info/signup">Start Your Free Trial</a>. 14-day free trial. No credit card
        required.
      </p>
    </>
  );
}
