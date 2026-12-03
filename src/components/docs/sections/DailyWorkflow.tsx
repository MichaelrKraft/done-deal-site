// Source: src/components/sections/HowItWorks.tsx (intro + steps), FAQ.tsx ("How does the AI
// transaction coordinator work?"), TCNotepad.tsx (intro + checklist via src/lib/tc-checklist.ts).
import { getFaq } from '@/lib/faqs';
import { CHECKLIST_ITEMS } from '@/lib/tc-checklist';

const steps = [
  'The AI reviews and tracks all transaction milestones from contract to close',
  'Instantly updates clients and team members with key deadlines and document requests',
  'Communicates in real time using natural, conversational messaging',
  'Works in the background so you can focus on relationships, not admin',
];

/** Docs: what the AI transaction coordinator does day to day. */
export default function DailyWorkflow() {
  return (
    <>
      <p>
        Say goodbye to manual task management. Done Deal automates the entire transaction journey
        with smart, conversational AI.
      </p>
      <p>{getFaq('How does the AI transaction coordinator work?').answer}</p>
      <h3>How it works</h3>
      <ol className="mb-4 list-decimal pl-6">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <h3>The full TC checklist</h3>
      <p>
        Your AI transaction coordinator runs the complete TC checklist — from contract acceptance
        through closing — without you lifting a finger.
      </p>
      <ul>
        {CHECKLIST_ITEMS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}
