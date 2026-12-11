// Source: src/components/sections/Hero.tsx (headline, audience pill, subtext),
// src/components/sections/FAQ.tsx ("What is Done Deal?"), src/components/sections/Benefits.tsx (value props),
// src/components/sections/TCNotepad.tsx ("Track all critical Colorado deadlines (MEC-based)").
import Section from '../Section';

const benefits = [
  ['AI-Powered Efficiency', 'Our AI agents handle your transactions seamlessly, eliminating human error and delays.'],
  ['Cost Savings', 'Enjoy professional transaction coordination at 50% less than traditional services.'],
  ['24/7 Availability', 'AI agents never sleep—your transactions move forward around the clock.'],
  [
    'Scalable Solutions',
    'Easily scale your business without hiring additional staff. Done Deal grows with you as you take on more deals.',
  ],
] as const;

/** Overview: what Done Deal is and who it is for. */
export default function Overview() {
  return (
    <Section id="overview">
      <p className="text-lg">
        <strong className="text-[#2c2420]">Half the Cost of a Human Transaction Coordinator.</strong> Save up to 21
        hours per transaction.
      </p>
      <p>
        Done Deal is an AI-powered transaction coordination platform for real estate professionals. It automates task
        tracking, deadline management, document collection, and vendor communication so you can close more deals with
        less stress.
      </p>

      <h3>Who it&apos;s for</h3>
      <p>
        Done Deal is built for real estate agents. It runs the complete TC checklist, from contract acceptance through
        closing, including tracking all critical Colorado deadlines (MEC-based).
      </p>

      <h3>Why agents choose Done Deal</h3>
      <ul>
        {benefits.map(([title, description]) => (
          <li key={title}>
            <strong className="text-[#2c2420]">{title}:</strong> {description}
          </li>
        ))}
      </ul>
    </Section>
  );
}
