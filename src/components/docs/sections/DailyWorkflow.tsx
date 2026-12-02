// Source: src/components/sections/HowItWorks.tsx (intro, steps), FAQ.tsx ("How does the AI transaction coordinator work?"), TCNotepad.tsx (checklist), Benefits.tsx (intro).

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

/** Docs "Your Daily Workflow" section body: what the AI does each day and the approval-based workflow. */
export default function DailyWorkflow() {
  return (
    <>
      <p>
        Say goodbye to manual task management. Done Deal automates the entire transaction journey with smart,
        conversational AI.
      </p>
      <p>
        Our AI TC monitors your active transactions 24/7, automatically tracks deadlines, sends follow-up emails,
        schedules appointments, and flags compliance issues — all while keeping you in control with an
        approval-based workflow.
      </p>
      <h3>How it works</h3>
      <ol>
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <h3>The full TC checklist</h3>
      <p>
        Your AI transaction coordinator runs the complete TC checklist — from contract acceptance through closing.
        That covers everything from congratulating the buyer when an offer is accepted, to booking important dates,
        to reminding all parties about dates, to coordinating client closing gifts.
      </p>
      <ul className="sm:columns-2 sm:gap-8">
        {checklist.map((item) => (
          <li key={item} className="break-inside-avoid">
            {item}
          </li>
        ))}
      </ul>
    </>
  );
}
