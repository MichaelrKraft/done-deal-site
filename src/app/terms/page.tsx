// DRAFT, pending legal review. Written by an agent; it covers use of this marketing site only and
// deliberately makes no claims about liability limits, governing law, or subscription billing,
// which need counsel and the app's actual billing terms (UNVERIFIED where those live).
import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Terms & Conditions | Done Deal',
  description: 'Terms for using the Done Deal marketing website.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms & Conditions" updated="December 9, 2026">
      <section>
        <p>
          These terms cover your use of the Done Deal marketing website (this site). Your use of the Done Deal application
          at app.done-deal.info is a separate service.
        </p>
      </section>

      <section>
        <h2>Information on this site</h2>
        <p>
          Content on this site, including pricing, savings estimates from the ROI calculator, and product descriptions,
          is provided for general information. Estimates are illustrative, not a quote or a guarantee of results.
          Nothing on this site is legal, tax or real estate advice.
        </p>
      </section>

      <section>
        <h2>Using this site</h2>
        <ul>
          <li>Submit accurate information in our forms, and only your own.</li>
          <li>Do not attempt to disrupt the site, overload it, or bypass its rate limits.</li>
          <li>Do not use the Reme chat or voice demo to generate unlawful or abusive content.</li>
        </ul>
      </section>

      <section>
        <h2>Privacy</h2>
        <p>
          How we handle information you submit is described in our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Questions about these terms: <a href="mailto:support@leadspot.ai">support@leadspot.ai</a>.
        </p>
      </section>
    </LegalPage>
  );
}
