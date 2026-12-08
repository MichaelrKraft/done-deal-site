// Copy source: src/components/sections/HowItWorks.tsx (intro + four steps, verbatim),
// src/data/faqs.ts ("How does the AI transaction coordinator work?"),
// src/components/sections/TCNotepad.tsx ("Every step. Handled." checklist, verbatim).
import Section, { SubHeading, BulletList } from '@/components/docs/Section';
import { faqAnswer } from '@/data/faqs';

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

/** Docs section 3: what the AI does each day and the approval-based workflow. */
export default function DailyWorkflow() {
  return (
    <Section id="daily-workflow">
      <p>
        Say goodbye to manual task management. Done Deal automates the entire transaction journey with
        smart, conversational AI.
      </p>
      <p>{faqAnswer('How does the AI transaction coordinator work?')}</p>

      <SubHeading>How it works</SubHeading>
      <ol className="space-y-3">
        {steps.map((step, index) => (
          <li key={step} className="flex items-start gap-3">
            <span className="flex-shrink-0 w-7 h-7 bg-[#00BEFF] rounded-full flex items-center justify-center text-black text-sm font-bold">
              {index + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>

      <SubHeading>The full workflow: every step, handled</SubHeading>
      <BulletList items={checklist} />
    </Section>
  );
}
