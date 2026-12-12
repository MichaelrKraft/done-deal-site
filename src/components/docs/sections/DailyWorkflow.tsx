// Source: src/components/sections/HowItWorks.tsx (intro + steps),
// src/components/sections/FAQ.tsx "How does the AI transaction coordinator work?" (via docs/faq.ts),
// src/components/sections/TCNotepad.tsx (CHECKLIST_ITEMS, "Every step. Handled."). All copy verbatim.
import Section, { FaqAnswer, DocsList } from '@/components/docs/Section';
import { DOCS_FAQ } from '@/components/docs/faq';

const steps = [
  'The AI reviews and tracks all transaction milestones from contract to close',
  'Instantly updates clients and team members with key deadlines and document requests',
  'Communicates in real time using natural, conversational messaging',
  'Works in the background so you can focus on relationships, not admin',
];

const checklist = [
  'Review full contract for accuracy & completeness',
  'Send congratulations email to client',
  'Create contact info sheet for all parties',
  'Communicate new contract to lender & title',
  'Track all critical Colorado deadlines (MEC-based)',
  'Track earnest money deposit to title',
  'Confirm title is ordered & obtained',
  'Ensure all disclosures reviewed & signed',
  'Collect & verify HOA / CIC documents',
  'Coordinate due diligence documents with all parties',
  'Coordinate inspection scheduling',
  'Follow up with lender on appraisal status',
  'Coordinate signatures for any amendments',
  'Track & remind all parties of upcoming deadlines',
  'Keep all parties updated throughout the transaction',
  'Ensure contract fully executed — all signatures & initials',
  'Pre-closing file compliance audit',
  'Coordinate final walkthrough scheduling',
  'Send closing information email to client',
  'Provide completed file to agent at closing',
];

/** Docs: what the AI TC does day to day. */
export default function DailyWorkflow() {
  return (
    <Section id="daily-workflow" title="Your Daily Workflow">
      <p>
        Say goodbye to manual task management. Done Deal automates the entire transaction journey
        with smart, conversational AI.
      </p>
      <ol className="space-y-3">
        {steps.map((step, i) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex-shrink-0 w-7 h-7 bg-[#00BEFF] rounded-full flex items-center justify-center text-black text-sm font-bold">
              {i + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>
      <FaqAnswer faq={DOCS_FAQ.howItWorks} />
      <h3 className="text-lg font-semibold text-white pt-2">Every step. Handled.</h3>
      <DocsList items={checklist} />
    </Section>
  );
}
