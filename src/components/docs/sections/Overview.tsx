// Source: src/components/sections/faqs.ts ("What is Done Deal?"), Hero.tsx (headline, subtext),
// Benefits.tsx (four value props), TCNotepad.tsx (intro sentence).
import { getFaqAnswer } from '@/components/sections/faqs';

const BENEFITS = [
  { title: 'AI-Powered Efficiency', description: 'Our AI agents handle your transactions seamlessly, eliminating human error and delays.' },
  { title: 'Cost Savings', description: 'Enjoy professional transaction coordination at 50% less than traditional services.' },
  { title: '24/7 Availability', description: 'AI agents never sleep—your transactions move forward around the clock.' },
  { title: 'Scalable Solutions', description: 'Easily scale your business without hiring additional staff. Done Deal grows with you as you take on more deals.' },
];

/** Docs: what Done Deal is and who it is for. */
export default function Overview() {
  return (
    <>
      <p>{getFaqAnswer('What is Done Deal?')}</p>
      <p>
        Half the cost of a human transaction coordinator. Save up to 21 hours per transaction. Your AI transaction
        coordinator runs the complete TC checklist — from contract acceptance through closing.
      </p>
      <h3>Why agents choose Done Deal</h3>
      <ul>
        {BENEFITS.map((b) => (
          <li key={b.title}>
            <strong className="text-white">{b.title}.</strong> {b.description}
          </li>
        ))}
      </ul>
    </>
  );
}
