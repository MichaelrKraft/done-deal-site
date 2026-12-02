// Source: src/components/sections/FAQ.tsx ("What integrations are available?").
import { Placeholder } from '@/components/docs/Callout';

/** Docs "Integrations" section body: sourced integration list plus a placeholder for CTM. */
export default function Integrations() {
  return (
    <>
      <p>
        Done Deal integrates with popular real estate tools including DocuSign, Google Calendar, and email providers.
        We&apos;re continuously adding new integrations based on user feedback.
      </p>
      <h3>CTM</h3>
      <Placeholder topic="the CTM integration" />
    </>
  );
}
