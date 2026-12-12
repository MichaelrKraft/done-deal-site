// Source: src/components/layout/Footer.tsx ("Contact" -> /contact),
// src/app/contact/page.tsx ("Book My Demo" form). No new product claims.
import Link from 'next/link';
import Section from '@/components/docs/Section';

/** Docs: how to reach the team. */
export default function Support() {
  return (
    <Section id="support" title="Support & FAQ">
      <p>
        Questions not answered here? Use the{' '}
        <Link href="/contact" className="text-[#00BEFF] font-medium hover:underline">
          contact page
        </Link>{' '}
        to send the team a message or book a demo.
      </p>
      <p>
        Common questions are answered in the sections above:{' '}
        <a href="#getting-started" className="text-[#00BEFF] hover:underline">setup</a>,{' '}
        <a href="#transactions" className="text-[#00BEFF] hover:underline">transaction types</a>,{' '}
        <a href="#deadlines" className="text-[#00BEFF] hover:underline">missed deadlines</a>, and{' '}
        <a href="#security" className="text-[#00BEFF] hover:underline">data security</a>.
      </p>
    </Section>
  );
}
