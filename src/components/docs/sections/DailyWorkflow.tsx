// Source: src/components/sections/HowItWorks.tsx (intro, four steps, example conversation),
// src/components/sections/FAQ.tsx ("How does the AI transaction coordinator work?", "Can I manage multiple transactions at once?"),
// src/components/sections/Benefits.tsx (intro paragraph), src/components/sections/FeatureCards.tsx (card copy).
import Section from '../Section';
import Callout from '../Callout';

const steps = [
  'The AI reviews and tracks all transaction milestones from contract to close',
  'Instantly updates clients and team members with key deadlines and document requests',
  'Communicates in real time using natural, conversational messaging',
  'Works in the background so you can focus on relationships, not admin',
] as const;

/** Daily Workflow: what the AI TC does each day and how approvals work. */
export default function DailyWorkflow() {
  return (
    <Section id="daily-workflow">
      <p>
        Say goodbye to manual task management. Done Deal automates the entire transaction journey with smart,
        conversational AI.
      </p>
      <ol>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <h3>You stay in control</h3>
      <p>
        Our AI TC monitors your active transactions 24/7, automatically tracks deadlines, sends follow-up emails,
        schedules appointments, and flags compliance issues — all while keeping you in control with an approval-based
        workflow.
      </p>
      <p>A typical exchange looks like this:</p>
      <div className="my-6 space-y-3 rounded-xl border border-[#e8e2d9] bg-white/60 p-5 text-[15px]">
        <div>
          <div className="text-xs font-semibold text-[#00739d]">Done Deal AI</div>
          <div className="text-[#5a4e44]">
            Contract received! I&apos;ve scheduled the home inspection for Thursday at 2pm. Should I notify all
            parties?
          </div>
        </div>
        <div>
          <div className="text-xs font-semibold text-[#7a6e63]">You</div>
          <div className="text-[#5a4e44]">Yes, please notify everyone.</div>
        </div>
        <div>
          <div className="text-xs font-semibold text-[#00739d]">Done Deal AI</div>
          <div className="text-[#5a4e44]">
            Done! I&apos;ve sent notifications to the buyer, seller, and lender. I&apos;ll follow up 24 hours before the
            inspection.
          </div>
        </div>
      </div>

      <h3>What gets handled for you</h3>
      <p>
        Never schedule another inspection or appraisal again. Our AI agents handle everything from congratulating the
        buyer when an offer is accepted, to booking important dates, to reminding all parties about dates, to
        coordinating client closing gifts.
      </p>
      <ul>
        <li>
          <strong className="text-[#2c2420]">AI-Powered Scheduling:</strong> AI schedules inspections, appraisals, and
          vendor appointments automatically — no back-and-forth emails required.
        </li>
        <li>
          <strong className="text-[#2c2420]">Automated Follow-Up &amp; Reminders:</strong> Keep deals moving forward
          with 24/7 smart follow-ups for agents, buyers, and lenders.
        </li>
        <li>
          <strong className="text-[#2c2420]">Real-Time Reporting &amp; Insights:</strong> Stay on top of your pipeline
          with visual dashboards, automated summaries, and performance metrics.
        </li>
      </ul>
      <Callout variant="note">
        Manage dozens of concurrent transactions from a single dashboard with real-time status updates and
        priority-based task sorting.
      </Callout>
    </Section>
  );
}
