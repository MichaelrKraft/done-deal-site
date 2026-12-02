// Source: src/components/sections/FeatureCards.tsx ("Automated Compliance Monitoring"), Pricing.tsx ("Real-Time Compliance Monitoring"), TCNotepad.tsx (contract review, compliance audit).
import { Placeholder } from '@/components/docs/Callout';

/** Docs "Compliance" section body: sourced compliance copy plus a placeholder for the specific checks. */
export default function Compliance() {
  return (
    <>
      <p>
        Compliance checks flag missing documents and regulatory issues automatically — before they become problems.
        Real-time compliance monitoring is included in every annual plan.
      </p>
      <ul>
        <li>Review full contract for accuracy &amp; completeness</li>
        <li>Pre-closing file compliance audit</li>
      </ul>
      <Placeholder topic="the specific compliance checks Done Deal runs" />
    </>
  );
}
