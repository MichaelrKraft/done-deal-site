// FAQ copy lives outside FAQ.tsx ('use client') so server components (home page JSON-LD, /docs) can read it.

export interface Faq {
  question: string;
  answer: string;
}

export const faqs: Faq[] = [
  {
    question: 'What is Done Deal?',
    answer: 'Done Deal is an AI-powered transaction coordination platform for real estate professionals. It automates task tracking, deadline management, document collection, and vendor communication so you can close more deals with less stress.',
  },
  {
    question: 'How does the AI transaction coordinator work?',
    answer: 'Our AI TC monitors your active transactions 24/7, automatically tracks deadlines, sends follow-up emails, schedules appointments, and flags compliance issues — all while keeping you in control with an approval-based workflow.',
  },
  {
    question: 'What types of transactions does Done Deal support?',
    answer: 'Done Deal supports buyer-side, seller-side, and dual-agency transactions. Whether it\'s a residential listing, a purchase, or a commercial deal, our system adapts to your workflow.',
  },
  {
    question: 'How long does it take to set up?',
    answer: 'Most agents are up and running within 24 hours. We provide a live onboarding session where we configure your transaction templates, vendor contacts, and notification preferences.',
  },
  {
    question: 'Can I manage multiple transactions at once?',
    answer: 'Absolutely. Done Deal is built for scale — manage dozens of concurrent transactions from a single dashboard with real-time status updates and priority-based task sorting.',
  },
  {
    question: 'Is my data secure?',
    answer: 'Yes. We use bank-level encryption, secure cloud infrastructure, and strict access controls. Your client data and transaction documents are never shared or used for training.',
  },
  {
    question: 'What integrations are available?',
    answer: 'Done Deal integrates with popular real estate tools including DocuSign, Google Calendar, and email providers. We\'re continuously adding new integrations based on user feedback.',
  },
  {
    question: 'Is there a free trial?',
    answer: 'Yes! We offer a 14-day free trial with full access to all features. No credit card required to get started.',
  },
  {
    question: 'How is Done Deal different from hiring a human transaction coordinator?',
    answer: 'A human TC costs $300–$500 per transaction, works business hours only, and can only juggle so many files at once. Done Deal\'s AI works 24/7, never misses a deadline, scales to any volume, and costs a fraction of the price — while still putting you in control of every email and decision that goes out.',
  },
  {
    question: 'What happens if something goes wrong or a deadline is missed?',
    answer: 'Done Deal sends escalating alerts before any deadline becomes critical — you\'ll know days in advance, not hours. If a deadline is breached, the system flags it as high-risk and surfaces it at the top of your dashboard immediately. You\'re never left in the dark.',
  },
];

/** Returns the answer to an FAQ question; throws if the question text changed, so /docs fails loudly instead of rendering blank. */
export function getFaqAnswer(question: string): string {
  const faq = faqs.find((f) => f.question === question);
  if (!faq) throw new Error(`FAQ question not found: ${question}`);
  return faq.answer;
}

/** Builds schema.org FAQPage JSON-LD for the given questions. */
export function faqPageJsonLd(items: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

/** Serialises JSON-LD for a <script> tag, escaping "<" so answer text cannot close the tag. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
