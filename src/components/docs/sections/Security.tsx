// Source: src/components/sections/FAQ.tsx ("Is my data secure?"), src/components/sections/Comparison.tsx
// ("Data Security: Encrypted & Secure").
import Section from '../Section';

/** Security & Privacy: encryption, access controls, no training on customer data. */
export default function Security() {
  return (
    <Section id="security">
      <p>
        We use bank-level encryption, secure cloud infrastructure, and strict access controls. Your client data and
        transaction documents are never shared or used for training.
      </p>
      <ul>
        <li>Bank-level encryption</li>
        <li>Secure cloud infrastructure</li>
        <li>Strict access controls</li>
        <li>Client data and transaction documents are never shared or used for training</li>
      </ul>
    </Section>
  );
}
