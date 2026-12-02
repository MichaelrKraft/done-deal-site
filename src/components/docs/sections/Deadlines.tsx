// Source: src/components/sections/TCNotepad.tsx (Colorado MEC deadlines), FAQ.tsx (missed deadlines), FeatureCards.tsx (scheduling, follow-ups), Pricing.tsx (feature list).
import { Placeholder } from '@/components/docs/Callout';

/** Docs "Deadlines & Calendar" section body: deadline tracking, escalating alerts, scheduling. */
export default function Deadlines() {
  return (
    <>
      <p>
        Done Deal tracks all critical Colorado deadlines (MEC-based), and tracks and reminds all parties of upcoming
        deadlines. Automated deadline tracking and alerts are included in every plan.
      </p>
      <h3>Escalating alerts and breach handling</h3>
      <p>
        Done Deal sends escalating alerts before any deadline becomes critical — you&apos;ll know days in advance, not
        hours. If a deadline is breached, the system flags it as high-risk and surfaces it at the top of your
        dashboard immediately. You&apos;re never left in the dark.
      </p>
      <h3>Scheduling and reminders</h3>
      <ul>
        <li>
          AI schedules inspections, appraisals, and vendor appointments automatically — no back-and-forth emails
          required.
        </li>
        <li>Keep deals moving forward with 24/7 smart follow-ups for agents, buyers, and lenders.</li>
        <li>Vendor scheduling and calendar sync. Done Deal integrates with Google Calendar.</li>
      </ul>
      <Placeholder topic="the full list of Colorado contract deadlines Done Deal tracks" />
    </>
  );
}
