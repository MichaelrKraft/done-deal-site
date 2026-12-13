// Source copy: src/components/sections/HowItWorks.tsx (steps + sample conversation), src/lib/faqs.ts
// ("How does the AI transaction coordinator work?"), src/components/sections/FeatureCards.tsx.
const steps = [
  'The AI reviews and tracks all transaction milestones from contract to close',
  'Instantly updates clients and team members with key deadlines and document requests',
  'Communicates in real time using natural, conversational messaging',
  'Works in the background so you can focus on relationships, not admin',
];

export default function DailyWorkflow() {
  return (
    <>
      <p>
        Our AI TC monitors your active transactions 24/7, automatically tracks deadlines, sends follow-up emails,
        schedules appointments, and flags compliance issues — all while keeping you in control with an
        approval-based workflow.
      </p>
      <h3 className="pt-2 text-xl font-semibold text-[#2c2420]">What happens on every deal</h3>
      <ol className="list-decimal space-y-2 pl-6">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <h3 className="pt-2 text-xl font-semibold text-[#2c2420]">Example: you approve, the AI acts</h3>
      <figure className="space-y-3 rounded-xl border border-[#e8e2d9] bg-[#2c2420]/5 p-4 text-sm">
        <p>
          <span className="font-semibold text-[#2c2420]">Done Deal AI:</span> Contract received! I&apos;ve scheduled
          the home inspection for Thursday at 2pm. Should I notify all parties?
        </p>
        <p>
          <span className="font-semibold text-[#2c2420]">You:</span> Yes, please notify everyone.
        </p>
        <p>
          <span className="font-semibold text-[#2c2420]">Done Deal AI:</span> Done! I&apos;ve sent notifications to
          the buyer, seller, and lender. I&apos;ll follow up 24 hours before the inspection.
        </p>
        <figcaption className="text-xs text-[#7a6e63]">Sample conversation from the product demo.</figcaption>
      </figure>
    </>
  );
}
