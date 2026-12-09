// Source: src/components/sections/faqs.ts ("What happens if something goes wrong or a deadline is missed?"),
// TCNotepad.tsx (deadline checklist items).
import { getFaqAnswer } from '@/components/sections/faqs';

const DEADLINE_TASKS = [
  'Track all critical Colorado deadlines (MEC-based)',
  'Track earnest money deposit to title',
  'Coordinate inspection scheduling',
  'Follow up with lender on appraisal status',
  'Track & remind all parties of upcoming deadlines',
  'Coordinate final walkthrough scheduling',
];

/** Docs: deadline tracking, alerts and breach handling. */
export default function Deadlines() {
  return (
    <>
      <ul>
        {DEADLINE_TASKS.map((task) => (
          <li key={task}>{task}</li>
        ))}
      </ul>
      <h3>Alerts and missed deadlines</h3>
      <p>{getFaqAnswer('What happens if something goes wrong or a deadline is missed?')}</p>
    </>
  );
}
