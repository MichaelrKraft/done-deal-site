// Copy source: src/data/faqs.ts ("What integrations are available?"), shared with src/components/sections/FAQ.tsx.
// CTM subsection is a placeholder until the owner confirms what the live integration does (followup #1).
import Section, { SubHeading } from '@/components/docs/Section';
import Callout from '@/components/docs/Callout';
import { faqAnswer } from '@/data/faqs';

/** Docs section 10: integrations; CTM specifics are a placeholder. */
export default function Integrations() {
  return (
    <Section id="integrations">
      <p>{faqAnswer('What integrations are available?')}</p>
      <SubHeading>CTM</SubHeading>
      <Callout variant="placeholder" topic="the CTM integration" />
    </Section>
  );
}
