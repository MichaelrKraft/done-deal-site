/**
 * FAQ entries quoted on /docs. Copied verbatim from the `faqs` array in
 * src/components/sections/FAQ.tsx (not exported there); keep in sync by hand.
 * Deliberately omits the free-trial and human-TC-cost entries: those are
 * billing/price claims and pricing is an owner decision.
 */
export interface DocsFaq {
  question: string;
  answer: string;
}

export const DOCS_FAQ = {
  whatIs: {
    question: 'What is Done Deal?',
    answer: 'Done Deal is an AI-powered transaction coordination platform for real estate professionals. It automates task tracking, deadline management, document collection, and vendor communication so you can close more deals with less stress.',
  },
  howItWorks: {
    question: 'How does the AI transaction coordinator work?',
    answer: 'Our AI TC monitors your active transactions 24/7, automatically tracks deadlines, sends follow-up emails, schedules appointments, and flags compliance issues — all while keeping you in control with an approval-based workflow.',
  },
  types: {
    question: 'What types of transactions does Done Deal support?',
    answer: 'Done Deal supports buyer-side, seller-side, and dual-agency transactions. Whether it\'s a residential listing, a purchase, or a commercial deal, our system adapts to your workflow.',
  },
  setup: {
    question: 'How long does it take to set up?',
    answer: 'Most agents are up and running within 24 hours. We provide a live onboarding session where we configure your transaction templates, vendor contacts, and notification preferences.',
  },
  multiple: {
    question: 'Can I manage multiple transactions at once?',
    answer: 'Absolutely. Done Deal is built for scale — manage dozens of concurrent transactions from a single dashboard with real-time status updates and priority-based task sorting.',
  },
  security: {
    question: 'Is my data secure?',
    answer: 'Yes. We use bank-level encryption, secure cloud infrastructure, and strict access controls. Your client data and transaction documents are never shared or used for training.',
  },
  missedDeadline: {
    question: 'What happens if something goes wrong or a deadline is missed?',
    answer: 'Done Deal sends escalating alerts before any deadline becomes critical — you\'ll know days in advance, not hours. If a deadline is breached, the system flags it as high-risk and surfaces it at the top of your dashboard immediately. You\'re never left in the dark.',
  },
} satisfies Record<string, DocsFaq>;
