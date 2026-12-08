// Copy source: src/data/faqs.ts ("What happens if something goes wrong or a deadline is missed?"),
// src/components/sections/TCNotepad.tsx (deadline checklist items), src/components/sections/Pricing.tsx (feature name).
import Section, { SubHeading, BulletList } from '@/components/docs/Section';
import { faqAnswer } from '@/data/faqs';

const tracked = [
  'Automated Deadline Tracking & Alerts',
  'Track all critical Colorado deadlines (MEC-based)',
  'Track & remind all parties of upcoming deadlines',
];

/** Docs section 5: MEC-based deadlines, escalating alerts, breach handling. */
export default function Deadlines() {
  return (
    <Section id="deadlines">
      <SubHeading>What Done Deal tracks</SubHeading>
      <BulletList items={tracked} />
      <SubHeading>Escalating alerts and missed deadlines</SubHeading>
      <p>{faqAnswer('What happens if something goes wrong or a deadline is missed?')}</p>
    </Section>
  );
}
