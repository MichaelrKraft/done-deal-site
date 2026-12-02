// Source: src/components/sections/FeatureCards.tsx ("AI-Powered Scheduling"), Pricing.tsx ("Vendor Scheduling & Calendar Sync"), FAQ.tsx (vendor contacts at onboarding).
import { Placeholder } from '@/components/docs/Callout';

/** Docs "Vendors" section body: sourced scheduling copy plus a placeholder for the vendor system. */
export default function Vendors() {
  return (
    <>
      <p>
        AI schedules inspections, appraisals, and vendor appointments automatically — no back-and-forth emails
        required. Your vendor contacts are configured during your live onboarding session.
      </p>
      <Placeholder topic="the vendor system" />
    </>
  );
}
