// Source: src/components/sections/TCNotepad.tsx (party communication items), FeatureCards.tsx
// ("Automated Follow-Up & Reminders"), FAQ.tsx (approval-based workflow, control of every email).
// Per-party workflows are a placeholder.
import Callout from '@/components/docs/Callout';

/** Docs: keeping every party informed; per-party workflows are a placeholder. */
export default function Parties() {
  return (
    <>
      <p>
        Done Deal keeps all parties updated throughout the transaction while putting you in
        control of every email and decision that goes out. Typical communication steps include:
      </p>
      <ul>
        <li>Send congratulations email to client</li>
        <li>Create contact info sheet for all parties</li>
        <li>Communicate new contract to lender &amp; title</li>
        <li>Keep all parties updated throughout the transaction</li>
        <li>Send closing information email to client</li>
      </ul>
      <Callout
        variant="placeholder"
        topic="workflows for buyer agents, seller agents, lenders and title"
      />
    </>
  );
}
