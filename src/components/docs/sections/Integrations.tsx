// Source: src/components/sections/FAQ.tsx ("What integrations are available?").
// PLACEHOLDER: CTM capabilities. Needs Mike's description of what the live integration does today.
import Section from '../Section';
import Callout from '../Callout';

/** Integrations: known integrations from the FAQ; CTM is a placeholder. */
export default function Integrations() {
  return (
    <Section id="integrations">
      <p>
        Done Deal integrates with popular real estate tools including DocuSign, Google Calendar, and email providers.
        We&apos;re continuously adding new integrations based on user feedback.
      </p>

      <h3>CTM</h3>
      <Callout variant="placeholder" topic="the CTM integration" />
    </Section>
  );
}
