// DRAFT, pending legal review. Written by an agent from what this repo's code does
// (src/app/api/*, src/app/beta/beta_migration.sql, src/app/contact/contact_submissions_migration.sql).
// It covers this marketing site only, not app.done-deal.info. Have counsel review before relying on it.
import type { Metadata } from 'next';
import Link from 'next/link';
import LegalPage from '@/components/legal/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy Policy | Done Deal',
  description: 'What information the Done Deal website collects, why, and who processes it.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 9, 2026">
      <section>
        <p>
          This policy covers the Done Deal marketing website (this site): the home page, the contact form, brokerage
          signup pages, and the Reme demo. The Done Deal application at app.done-deal.info is a separate service and is
          not covered here.
        </p>
      </section>

      <section>
        <h2>Information we collect</h2>
        <p>We only collect what you type into a form on this site, plus basic technical details sent with the request.</p>
        <ul>
          <li>
            <strong>Contact form:</strong> your name, email, phone number (optional), company (optional) and message.
            We also store the IP address and browser user agent the request came from.
          </li>
          <li>
            <strong>Brokerage signup pages:</strong> your first name, last name, email and phone number, plus which
            brokerage page you signed up from and whether you received a free-deal spot.
          </li>
          <li>
            <strong>Reme chat and voice demo:</strong> the text you send to Reme, which is passed to Google to generate a
            reply or audio.
          </li>
          <li>
            <strong>Rate limiting:</strong> your IP address is held briefly in server memory to limit how often a form
            can be submitted. It is not written to a database for this purpose.
          </li>
        </ul>
        <p>This site&apos;s code does not include analytics or advertising trackers.</p>
      </section>

      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To respond to your inquiry or signup and follow up with you about Done Deal.</li>
          <li>To send you a confirmation email after a brokerage signup.</li>
          <li>To notify our team that a new inquiry or signup arrived.</li>
          <li>To protect the site from spam and abuse.</li>
        </ul>
      </section>

      <section>
        <h2>Service providers that process it</h2>
        <ul>
          <li><strong>Supabase</strong>: stores contact form submissions and brokerage signups.</li>
          <li><strong>Resend</strong>: sends the emails described above.</li>
          <li><strong>Telegram</strong>: delivers new-inquiry and new-signup notifications to our team.</li>
          <li><strong>Google (Gemini API)</strong>: generates Reme chat replies and voice audio.</li>
        </ul>
      </section>

      <section>
        <h2>Your choices</h2>
        <p>
          To ask what we hold about you, or to have it corrected or deleted, email{' '}
          <a href="mailto:support@leadspot.ai">support@leadspot.ai</a>. You can also reach us through the{' '}
          <Link href="/contact">contact page</Link>.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>We will update the date at the top of this page when this policy changes.</p>
      </section>
    </LegalPage>
  );
}
