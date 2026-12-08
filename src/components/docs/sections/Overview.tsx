// Copy source: src/data/faqs.ts ("What is Done Deal?", shared with src/components/sections/FAQ.tsx),
// src/components/sections/Hero.tsx (audience badge, headline, hours saved),
// src/components/sections/Benefits.tsx (intro paragraph + four value props, verbatim).
import Section, { SubHeading } from '@/components/docs/Section';
import { faqAnswer } from '@/data/faqs';

const benefits = [
  {
    title: 'AI-Powered Efficiency',
    description: 'Our AI agents handle your transactions seamlessly, eliminating human error and delays.',
  },
  {
    title: 'Cost Savings',
    description: 'Enjoy professional transaction coordination at 50% less than traditional services.',
  },
  {
    title: '24/7 Availability',
    description: 'AI agents never sleep—your transactions move forward around the clock.',
  },
  {
    title: 'Scalable Solutions',
    description: 'Easily scale your business without hiring additional staff. Done Deal grows with you as you take on more deals.',
  },
];

/** Docs section 1: what Done Deal is and who it is for. */
export default function Overview() {
  return (
    <Section id="overview">
      <p>{faqAnswer('What is Done Deal?')}</p>

      <SubHeading>Who it&apos;s for</SubHeading>
      <p>
        Done Deal is built for real estate agents. Half the cost of a human transaction coordinator:
        save up to 21 hours per transaction. AI TCs are half the cost of a human TC.
      </p>

      <SubHeading>Why agents choose Done Deal</SubHeading>
      <p>
        Never schedule another inspection or appraisal again. Our AI agents handle everything from
        congratulating the buyer when an offer is accepted, to booking important dates, to reminding
        all parties about dates, to coordinating client closing gifts.
      </p>
      <dl className="grid gap-4 sm:grid-cols-2">
        {benefits.map((benefit) => (
          <div key={benefit.title} className="rounded-xl border border-white/10 bg-white/5 p-5">
            <dt className="font-semibold text-[#00BEFF] mb-1">{benefit.title}</dt>
            <dd>{benefit.description}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
