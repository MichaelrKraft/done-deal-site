'use client';
// Client component because it reads CHECKLIST_ITEMS from a 'use client' module.
// Source: src/components/sections/FAQ.tsx ("What types of transactions does Done Deal support?",
// "Can I manage multiple transactions at once?"), src/components/sections/TCNotepad.tsx (full checklist),
// src/components/sections/FeatureCards.tsx ("Multiple Transactions, One Dashboard").
import Section from '../Section';
import { CHECKLIST_ITEMS } from '@/components/sections/TCNotepad';

/** Transactions: supported deal types and the contract-to-close checklist. */
export default function Transactions() {
  return (
    <Section id="transactions">
      <h3>Supported transaction types</h3>
      <p>
        Done Deal supports buyer-side, seller-side, and dual-agency transactions. Whether it&apos;s a residential
        listing, a purchase, or a commercial deal, our system adapts to your workflow.
      </p>

      <h3>Multiple transactions, one dashboard</h3>
      <p>
        Done Deal is built for scale — manage dozens of concurrent transactions from a single dashboard with real-time
        status updates and priority-based task sorting. Manage all your deals, clients, and agents from one centralized
        workspace with ease.
      </p>

      <h3>Every step, handled</h3>
      <p>
        Your AI transaction coordinator runs the complete TC checklist — from contract acceptance through closing:
      </p>
      <ol>
        {CHECKLIST_ITEMS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    </Section>
  );
}
