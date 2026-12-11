// Source: src/components/sections/FAQ.tsx ("What happens if something goes wrong or a deadline is missed?",
// "What integrations are available?"), src/components/sections/TCNotepad.tsx (Colorado MEC deadline items),
// src/components/sections/Pricing.tsx (feature list), src/components/sections/FeatureCards.tsx ("Smart Transaction Tracking").
import Section from '../Section';

/** Deadlines & Calendar: Colorado MEC deadline tracking, escalating alerts, breach handling. */
export default function Deadlines() {
  return (
    <Section id="deadlines">
      <h3>Colorado deadline tracking</h3>
      <p>
        Done Deal tracks all critical Colorado deadlines (MEC-based) and tracks and reminds all parties of upcoming
        deadlines. Smart transaction tracking follows every step of the deal automatically with built-in milestone
        monitoring and alerts.
      </p>

      <h3>Escalating alerts</h3>
      <p>
        Done Deal sends escalating alerts before any deadline becomes critical — you&apos;ll know days in advance, not
        hours.
      </p>

      <h3>If a deadline is breached</h3>
      <p>
        If a deadline is breached, the system flags it as high-risk and surfaces it at the top of your dashboard
        immediately. You&apos;re never left in the dark.
      </p>

      <h3>Calendar</h3>
      <p>
        Every plan includes vendor scheduling and calendar sync, and Done Deal integrates with Google Calendar. See{' '}
        <a href="#integrations">Integrations</a>.
      </p>
    </Section>
  );
}
