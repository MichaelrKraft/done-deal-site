// Source: src/components/sections/HowItWorks.tsx (intro, steps, example conversation),
// faqs.ts ("How does the AI transaction coordinator work?"), TCNotepad.tsx (checklist items).
import { getFaqAnswer } from '@/components/sections/faqs';

const STEPS = [
  'The AI reviews and tracks all transaction milestones from contract to close',
  'Instantly updates clients and team members with key deadlines and document requests',
  'Communicates in real time using natural, conversational messaging',
  'Works in the background so you can focus on relationships, not admin',
];

const CONVERSATION = [
  { from: 'Done Deal AI', text: 'Contract received! I’ve scheduled the home inspection for Thursday at 2pm. Should I notify all parties?' },
  { from: 'You', text: 'Yes, please notify everyone.' },
  { from: 'Done Deal AI', text: 'Done! I’ve sent notifications to the buyer, seller, and lender. I’ll follow up 24 hours before the inspection.' },
];

/** Docs: what the AI TC does each day and how approvals work. */
export default function DailyWorkflow() {
  return (
    <>
      <p>
        Say goodbye to manual task management. Done Deal automates the entire transaction journey with smart,
        conversational AI.
      </p>
      <p>{getFaqAnswer('How does the AI transaction coordinator work?')}</p>
      <h3>What happens on each transaction</h3>
      <ul>
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
      <h3>Example: you stay in control</h3>
      <div className="space-y-3">
        {CONVERSATION.map((m, i) => (
          <div key={i} className="rounded-lg bg-white/5 p-4">
            <p className={`text-sm mb-1 ${m.from === 'You' ? 'text-gray-400' : 'text-[#00BEFF]'}`}>{m.from}</p>
            <p>{m.text}</p>
          </div>
        ))}
      </div>
    </>
  );
}
