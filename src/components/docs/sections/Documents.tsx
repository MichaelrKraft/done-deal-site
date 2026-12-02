// Source: src/components/sections/Pricing.tsx ("Document Management & Scanning"), FAQ.tsx (document collection, DocuSign), TCNotepad.tsx (document checklist items).
import { Placeholder } from '@/components/docs/Callout';

/** Docs "Documents & Forms" section body: sourced document features plus a placeholder for the form library. */
export default function Documents() {
  return (
    <>
      <p>
        Document management and scanning are included in every annual plan. Done Deal automates document collection
        as part of every transaction, and integrates with DocuSign.
      </p>
      <h3>Documents Done Deal tracks for you</h3>
      <ul>
        <li>Ensure all disclosures reviewed &amp; signed</li>
        <li>Collect &amp; verify HOA / CIC documents</li>
        <li>Coordinate due diligence documents with all parties</li>
        <li>Coordinate signatures for any amendments</li>
        <li>Ensure contract fully executed — all signatures &amp; initials</li>
        <li>Provide completed file to agent at closing</li>
      </ul>
      <Placeholder topic="supported forms and templates" />
    </>
  );
}
