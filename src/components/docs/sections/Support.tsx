'use client';
// Client component because it reads `faqs` from a 'use client' module.
// Source: src/components/sections/FAQ.tsx (all questions and answers, reused for FAQPage JSON-LD),
// src/components/sections/Pricing.tsx ("24/7 Support"), src/app/contact/page.tsx (contact form route).
import Link from 'next/link';
import Section from '../Section';
import { SUPPORT_EMAIL } from '../tocItems';
import { faqs } from '@/components/sections/FAQ';

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: { '@type': 'Answer', text: faq.answer },
  })),
};

/** Support & FAQ: how to reach the team, plus the site FAQ with FAQPage structured data. */
export default function Support() {
  return (
    <Section id="support">
      <h3>Contact the team</h3>
      <p>Every plan includes 24/7 support.</p>
      <ul>
        <li>
          Send us a message through the <Link href="/contact">contact form</Link>.
        </li>
        <li>
          Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </li>
      </ul>

      <h3>Frequently asked questions</h3>
      <div className="space-y-3">
        {faqs.map((faq) => (
          <details key={faq.question} className="rounded-xl border border-[#e8e2d9] bg-white/60 px-5 py-3">
            <summary className="cursor-pointer font-semibold text-[#2c2420] marker:text-[#00BEFF]">
              {faq.question}
            </summary>
            <div className="mt-2 text-[#5a4e44] leading-relaxed">{faq.answer}</div>
          </details>
        ))}
      </div>

      <script
        type="application/ld+json"
        // Static copy from FAQ.tsx; escape "<" so no answer text can close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c') }}
      />
    </Section>
  );
}
