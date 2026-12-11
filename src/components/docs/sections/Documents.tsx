// Source: src/components/sections/FAQ.tsx ("What is Done Deal?" document collection, "What integrations are available?" DocuSign),
// src/components/sections/Pricing.tsx ("Document Management & Scanning"), src/components/sections/TCNotepad.tsx (document checklist items).
// PLACEHOLDER: CREC form library detail. Needs Mike's list of supported forms.
import Section from '../Section';
import Callout from '../Callout';

/** Documents & Forms: document collection and signatures; form library is a placeholder. */
export default function Documents() {
  return (
    <Section id="documents">
      <p>
        Done Deal automates document collection as part of every transaction, and every plan includes document
        management and scanning. Done Deal also integrates with DocuSign (see <a href="#integrations">Integrations</a>).
      </p>
      <h3>Documents your AI TC tracks</h3>
      <ul>
        <li>Ensure all disclosures reviewed &amp; signed</li>
        <li>Collect &amp; verify HOA / CIC documents</li>
        <li>Coordinate due diligence documents with all parties</li>
        <li>Coordinate signatures for any amendments</li>
        <li>Ensure contract fully executed — all signatures &amp; initials</li>
        <li>Provide completed file to agent at closing</li>
      </ul>

      <h3>Form library (CREC forms and templates)</h3>
      <Callout variant="placeholder" topic="supported CREC forms and templates" />
    </Section>
  );
}
