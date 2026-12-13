// Source copy: src/lib/faqs.ts ("What integrations are available?"). CTM capabilities are not documented
// anywhere in the repo yet, so CTM is a placeholder (do not invent them).
import Callout from '@/components/docs/Callout';

export default function Integrations() {
  return (
    <>
      <p>
        Done Deal integrates with popular real estate tools including DocuSign, Google Calendar, and email
        providers. We&apos;re continuously adding new integrations based on user feedback.
      </p>
      <ul className="list-disc space-y-1 pl-6">
        <li>DocuSign</li>
        <li>Google Calendar</li>
        <li>Email providers</li>
      </ul>
      <h3 className="pt-2 text-xl font-semibold text-[#2c2420]">CTM</h3>
      <Callout variant="placeholder" topic="the CTM integration" />
    </>
  );
}
