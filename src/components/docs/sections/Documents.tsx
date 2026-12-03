// Source: src/components/sections/Pricing.tsx ("Document Management & Scanning"), TCNotepad.tsx
// (signature and disclosure items), FAQ.tsx ("What integrations are available?" for DocuSign).
// Form library detail is a placeholder: no public copy lists supported forms yet.
import Callout from '@/components/docs/Callout';

/** Docs: document handling and signatures; form library is a placeholder. */
export default function Documents() {
  return (
    <>
      <p>
        Document management and scanning are included in every plan, and Done Deal integrates with
        DocuSign. Along the way, your AI transaction coordinator will:
      </p>
      <ul>
        <li>Ensure all disclosures reviewed &amp; signed</li>
        <li>Coordinate signatures for any amendments</li>
        <li>Ensure contract fully executed — all signatures &amp; initials</li>
        <li>Provide completed file to agent at closing</li>
      </ul>
      <Callout variant="placeholder" topic="supported contract forms and the form library" />
    </>
  );
}
