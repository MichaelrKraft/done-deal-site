// Source: src/components/sections/FeatureCards.tsx ("Automated Compliance Monitoring"),
// TCNotepad.tsx (contract review, HOA / CIC, pre-closing audit), BetaHero.tsx /
// YourCastleHero.tsx ("Colorado compliance built in"). The list of specific checks is a placeholder.
import Callout from '@/components/docs/Callout';

/** Docs: compliance monitoring; the specific checks are a placeholder. */
export default function Compliance() {
  return (
    <>
      <p>
        Colorado compliance is built in. Compliance checks flag missing documents and regulatory
        issues automatically — before they become problems. This includes:
      </p>
      <ul>
        <li>Review full contract for accuracy &amp; completeness</li>
        <li>Collect &amp; verify HOA / CIC documents</li>
        <li>Pre-closing file compliance audit</li>
      </ul>
      <Callout variant="placeholder" topic="the specific compliance checks Done Deal runs" />
    </>
  );
}
