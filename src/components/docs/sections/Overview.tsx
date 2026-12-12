// Source: src/components/sections/Hero.tsx (pill, headline, subtext),
// src/components/sections/Benefits.tsx (intro + benefits list),
// src/components/sections/FAQ.tsx "What is Done Deal?" (via docs/faq.ts). All copy verbatim.
import Section, { FaqAnswer } from '@/components/docs/Section';
import { DOCS_FAQ } from '@/components/docs/faq';

const benefits = [
  { title: 'AI-Powered Efficiency', description: 'Our AI agents handle your transactions seamlessly, eliminating human error and delays.' },
  { title: 'Cost Savings', description: 'Enjoy professional transaction coordination at 50% less than traditional services.' },
  { title: '24/7 Availability', description: 'AI agents never sleep—your transactions move forward around the clock.' },
  { title: 'Scalable Solutions', description: 'Easily scale your business without hiring additional staff. Done Deal grows with you as you take on more deals.' },
];

/** Docs: what Done Deal is and who it is for. */
export default function Overview() {
  return (
    <Section id="overview" title="Overview">
      <p className="text-xl text-white font-semibold">Half the Cost of a Human Transaction Coordinator.</p>
      <p>
        What&apos;s your hourly rate? Save up to 21 hours per transaction. AI TC&apos;s are half the
        cost of a human TC
      </p>
      <p>
        <span className="text-[#00BEFF] font-semibold">Who it&apos;s for:</span> For Real Estate Agents
      </p>
      <FaqAnswer faq={DOCS_FAQ.whatIs} />
      <h3 className="text-lg font-semibold text-white pt-2">Why Choose Done Deal?</h3>
      <p>
        Never schedule another inspection or appraisal again. Our AI agents handle everything from
        congratulating the buyer when an offer is accepted, to booking important dates, to reminding
        all parties about dates, to coordinating client closing gifts.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {benefits.map((b) => (
          <div key={b.title} className="bg-white/5 rounded-xl p-5 border border-white/10">
            <p className="font-bold text-[#00BEFF] mb-1">{b.title}</p>
            <p className="text-sm">{b.description}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
