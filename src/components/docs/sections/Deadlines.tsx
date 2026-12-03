// Source: src/components/sections/TCNotepad.tsx (Colorado MEC-based deadlines, reminders),
// FAQ.tsx ("What happens if something goes wrong or a deadline is missed?"),
// FeatureCards.tsx ("Automated Follow-Up & Reminders"), Pricing.tsx feature list.
import { getFaq } from '@/lib/faqs';

/** Docs: deadline tracking, escalating alerts and breach handling. */
export default function Deadlines() {
  return (
    <>
      <p>
        Done Deal tracks all critical Colorado deadlines (MEC-based) and reminds all parties of
        upcoming deadlines. Automated deadline tracking and alerts are included in every plan.
      </p>
      <h3>Escalating alerts and missed deadlines</h3>
      <p>{getFaq('What happens if something goes wrong or a deadline is missed?').answer}</p>
      <h3>Follow-ups and calendar</h3>
      <p>
        Keep deals moving forward with 24/7 smart follow-ups for agents, buyers, and lenders.
        Vendor scheduling and calendar sync are part of the platform, and Done Deal integrates
        with Google Calendar (see <a href="#integrations">Integrations</a>).
      </p>
    </>
  );
}
