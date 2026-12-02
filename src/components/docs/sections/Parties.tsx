// Source: src/components/sections/HowItWorks.tsx (steps), FeatureCards.tsx ("Automated Follow-Up & Reminders"), TCNotepad.tsx (party checklist items), FAQ.tsx (control of every email).
import { Placeholder } from '@/components/docs/Callout';

/** Docs "Parties & Communication" section body: sourced communication copy plus a placeholder for per-party workflows. */
export default function Parties() {
  return (
    <>
      <p>
        Done Deal instantly updates clients and team members with key deadlines and document requests, communicating
        in real time using natural, conversational messaging. You stay in control of every email and decision that
        goes out.
      </p>
      <ul>
        <li>Create contact info sheet for all parties</li>
        <li>Communicate new contract to lender &amp; title</li>
        <li>Keep deals moving forward with 24/7 smart follow-ups for agents, buyers, and lenders</li>
        <li>Keep all parties updated throughout the transaction</li>
      </ul>
      <Placeholder topic="buyer agent, seller agent, lender and title workflows" />
    </>
  );
}
