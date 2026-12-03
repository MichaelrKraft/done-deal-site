// Source: src/components/sections/FAQ.tsx ("What is Done Deal?"), Hero.tsx (headline, badge,
// subtext), FeatureCards.tsx (heading), Benefits.tsx (benefits list).
import { getFaq } from '@/lib/faqs';

const benefits = [
  { title: 'AI-Powered Efficiency', description: 'Our AI agents handle your transactions seamlessly, eliminating human error and delays.' },
  { title: 'Cost Savings', description: 'Enjoy professional transaction coordination at 50% less than traditional services.' },
  { title: '24/7 Availability', description: 'AI agents never sleep—your transactions move forward around the clock.' },
  { title: 'Scalable Solutions', description: 'Easily scale your business without hiring additional staff. Done Deal grows with you as you take on more deals.' },
];

/** Docs: what Done Deal is and who it is for. */
export default function Overview() {
  return (
    <>
      <p>{getFaq('What is Done Deal?').answer}</p>
      <p>
        Half the Cost of a Human Transaction Coordinator. Save up to 21 hours per transaction.
      </p>
      <h3>Who it&apos;s for</h3>
      <p>
        Done Deal is built for brokerages and agents. Streamline your transaction coordination from
        contract to close so you can focus on selling homes, not managing paperwork.
      </p>
      <h3>Why agents choose Done Deal</h3>
      <ul>
        {benefits.map((b) => (
          <li key={b.title}>
            <strong>{b.title}:</strong> {b.description}
          </li>
        ))}
      </ul>
    </>
  );
}
