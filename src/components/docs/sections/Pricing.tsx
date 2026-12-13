// Source copy: src/components/sections/Pricing.tsx (shared features + plan includes, no prices).
// Dollar amounts are deliberately NOT repeated here: pricing has changed several times and the home page is the
// single source of truth. Owner decision: add figures once pricing is locked.
import Link from 'next/link';

const included = [
  'AI Transaction Coordination',
  'Automated Deadline Tracking & Alerts',
  'Email Drafting & Follow-Up Automation',
  'Real-Time Compliance Monitoring',
  'Multi-Transaction Dashboard',
  'Vendor Scheduling & Calendar Sync',
  'Document Management & Scanning',
];

export default function Pricing() {
  return (
    <>
      <p>Every plan includes:</p>
      <ul className="list-disc space-y-1 pl-6">
        {included.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <p>Plans also include Live Onboarding, a 14-Day Free Trial, Cancel Anytime, and 24/7 Support.</p>
      <p>
        <Link href="/#pricing" className="font-medium text-[#007aa3] underline">
          See current plans and prices
        </Link>
      </p>
    </>
  );
}
