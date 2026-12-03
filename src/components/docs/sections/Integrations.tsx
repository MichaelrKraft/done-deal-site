// Source: src/components/sections/FAQ.tsx ("What integrations are available?").
// CTM is a placeholder: no public copy describes it yet.
import Callout from '@/components/docs/Callout';
import { getFaq } from '@/lib/faqs';

/** Docs: available integrations; CTM detail is a placeholder. */
export default function Integrations() {
  return (
    <>
      <p>{getFaq('What integrations are available?').answer}</p>
      <h3>CTM</h3>
      <Callout variant="placeholder" topic="the CTM integration" />
    </>
  );
}
