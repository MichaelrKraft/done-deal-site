// Source copy: src/lib/faqs.ts ("What is Done Deal?" document collection, "What integrations are available?" DocuSign),
// src/components/sections/Pricing.tsx (Document Management & Scanning),
// src/components/sections/FeatureCards.tsx (Automated Compliance Monitoring).
// The form library detail is NOT public copy yet, so it is a placeholder.
import Callout from '@/components/docs/Callout';

export default function Documents() {
  return (
    <>
      <p>
        Done Deal automates document collection, and document management and scanning are included. Compliance
        checks flag missing documents automatically — before they become problems. Done Deal integrates with
        DocuSign.
      </p>
      <Callout variant="placeholder" topic="supported forms and templates" />
    </>
  );
}
