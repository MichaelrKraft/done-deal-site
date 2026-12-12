// Source: src/components/sections/FAQ.tsx "What happens if something goes wrong or a deadline is missed?"
// (via docs/faq.ts), src/components/sections/TCNotepad.tsx (two deadline checklist items). Copy verbatim.
import Section, { FaqAnswer, DocsList } from '@/components/docs/Section';
import { DOCS_FAQ } from '@/components/docs/faq';

/** Docs: deadline tracking and missed-deadline handling. */
export default function Deadlines() {
  return (
    <Section id="deadlines" title="Deadlines & Calendar">
      <DocsList
        items={[
          'Track all critical Colorado deadlines (MEC-based)',
          'Track & remind all parties of upcoming deadlines',
        ]}
      />
      <FaqAnswer faq={DOCS_FAQ.missedDeadline} />
    </Section>
  );
}
