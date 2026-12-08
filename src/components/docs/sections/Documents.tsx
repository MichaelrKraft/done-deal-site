// Copy source: src/components/sections/TCNotepad.tsx (document checklist items), src/components/sections/Pricing.tsx
// (feature name), src/data/faqs.ts (DocuSign integration). Form library is a placeholder pending owner copy.
import Section, { SubHeading, BulletList } from '@/components/docs/Section';
import Callout from '@/components/docs/Callout';

const documentWork = [
  'Document Management & Scanning',
  'Ensure all disclosures reviewed & signed',
  'Collect & verify HOA / CIC documents',
  'Coordinate due diligence documents with all parties',
  'Coordinate signatures for any amendments',
  'Ensure contract fully executed — all signatures & initials',
];

/** Docs section 6: document handling; CREC form library details are a placeholder. */
export default function Documents() {
  return (
    <Section id="documents">
      <p>
        Done Deal integrates with DocuSign (see <a href="#integrations" className="text-[#00BEFF] hover:underline">Integrations</a>).
      </p>
      <BulletList items={documentWork} />
      <SubHeading>Forms library</SubHeading>
      <Callout variant="placeholder" topic="supported CREC forms and templates" />
    </Section>
  );
}
