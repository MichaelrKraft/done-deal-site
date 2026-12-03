// Source: src/components/sections/FeatureCards.tsx ("AI-Powered Scheduling"), Pricing.tsx
// ("Vendor Scheduling & Calendar Sync"), FAQ.tsx (vendor contacts set up at onboarding),
// TCNotepad.tsx (inspection and appraisal items). Vendor system detail is a placeholder.
import Callout from '@/components/docs/Callout';

/** Docs: vendor scheduling; the vendor system itself is a placeholder. */
export default function Vendors() {
  return (
    <>
      <p>
        AI schedules inspections, appraisals, and vendor appointments automatically — no
        back-and-forth emails required. Your vendor contacts are configured during your live
        onboarding session.
      </p>
      <ul>
        <li>Coordinate inspection scheduling</li>
        <li>Follow up with lender on appraisal status</li>
      </ul>
      <Callout variant="placeholder" topic="the vendor system" />
    </>
  );
}
