import type { ReactNode } from 'react';
import Link from 'next/link';
import Section from './Section';
import Callout, { ComingSoon } from './Callout';
import { DOC_SECTIONS, type DocSectionId } from './sections';

// Content rule: every claim below is copied from existing site copy (source named per section).
// Anything without authoritative copy is a <ComingSoon>. Do not invent product facts here.

const linkClass = 'text-[#007aa8] underline';

const BODY: Record<DocSectionId, ReactNode> = {
  // Source: sections/FAQ.tsx "What is Done Deal?"; sections/Benefits.tsx (cost claim left out, see Pricing).
  overview: (
    <>
      <p>
        Done Deal is an AI-powered transaction coordination platform for real estate professionals. It automates task
        tracking, deadline management, document collection, and vendor communication so you can close more deals with
        less stress.
      </p>
      <ul className="list-disc space-y-2 pl-6">
        <li><strong>AI-Powered Efficiency.</strong> Our AI agents handle your transactions seamlessly, eliminating human error and delays.</li>
        <li><strong>24/7 Availability.</strong> AI agents never sleep, so your transactions move forward around the clock.</li>
        <li><strong>Scalable Solutions.</strong> Easily scale your business without hiring additional staff. Done Deal grows with you as you take on more deals.</li>
      </ul>
    </>
  ),

  // Source: sections/FAQ.tsx "How long does it take to set up?"; CTA link from layout/Navbar.tsx.
  'getting-started': (
    <>
      <p>
        Most agents are up and running within 24 hours. We provide a live onboarding session where we configure your
        transaction templates, vendor contacts, and notification preferences.
      </p>
      <p>
        <a href="https://app.done-deal.info/signup" className={linkClass}>Start your free trial</a> to get going.
      </p>
    </>
  ),

  // Source: sections/HowItWorks.tsx steps; sections/FAQ.tsx "How does the AI transaction coordinator work?".
  'daily-workflow': (
    <>
      <p>
        Our AI TC monitors your active transactions 24/7, automatically tracks deadlines, sends follow-up emails,
        schedules appointments, and flags compliance issues, all while keeping you in control with an approval-based
        workflow.
      </p>
      <ol className="list-decimal space-y-2 pl-6">
        <li>The AI reviews and tracks all transaction milestones from contract to close.</li>
        <li>Instantly updates clients and team members with key deadlines and document requests.</li>
        <li>Communicates in real time using natural, conversational messaging.</li>
        <li>Works in the background so you can focus on relationships, not admin.</li>
      </ol>
    </>
  ),

  // Source: sections/FAQ.tsx "What types of transactions..." and "Can I manage multiple transactions at once?".
  transactions: (
    <>
      <p>
        Done Deal supports buyer-side, seller-side, and dual-agency transactions. Whether it&apos;s a residential
        listing, a purchase, or a commercial deal, our system adapts to your workflow.
      </p>
      <p>
        Done Deal is built for scale: manage dozens of concurrent transactions from a single dashboard with real-time
        status updates and priority-based task sorting.
      </p>
    </>
  ),

  // Source: sections/FAQ.tsx "What happens if something goes wrong..."; MEC line from the welcome email in api/beta/[slug]/signup/route.ts.
  deadlines: (
    <>
      <p>Colorado deadlines are calculated from your MEC date automatically.</p>
      <p>
        Done Deal sends escalating alerts before any deadline becomes critical, so you&apos;ll know days in advance, not
        hours. If a deadline is breached, the system flags it as high-risk and surfaces it at the top of your dashboard
        immediately. You&apos;re never left in the dark.
      </p>
    </>
  ),

  // Source: sections/FAQ.tsx "What integrations are available?" (DocuSign). Form library has no public copy yet.
  documents: (
    <>
      <p>Done Deal automates document collection and integrates with DocuSign.</p>
      <ComingSoon topic="the supported form library" />
    </>
  ),

  // Source: sections/FAQ.tsx (vendor communication, vendor contacts configured at onboarding). No public copy for the vendor system.
  vendors: (
    <>
      <p>
        Done Deal handles vendor communication as part of transaction coordination, and your vendor contacts are
        configured during your onboarding session.
      </p>
      <ComingSoon topic="the vendor system" />
    </>
  ),

  // Source: sections/HowItWorks.tsx step 2. Per-role workflows have no public copy yet.
  parties: (
    <>
      <p>Done Deal instantly updates clients and team members with key deadlines and document requests.</p>
      <ComingSoon topic="buyer agent, seller agent, lender, and title workflows" />
    </>
  ),

  // Source: sections/FAQ.tsx ("flags compliance issues"); examples from the welcome email in api/beta/[slug]/signup/route.ts.
  compliance: (
    <>
      <p>
        Done Deal flags compliance issues as part of monitoring your transactions. Examples it watches for include HOA,
        solar, and pre-1978 properties.
      </p>
      <ComingSoon topic="the specific compliance checks" />
    </>
  ),

  // Source: sections/FAQ.tsx "What integrations are available?". CTM has no public copy yet.
  integrations: (
    <>
      <p>
        Done Deal integrates with popular real estate tools including DocuSign, Google Calendar, and email providers.
        We&apos;re continuously adding new integrations based on user feedback.
      </p>
      <ComingSoon topic="the CTM integration" />
    </>
  ),

  // Source: sections/FAQ.tsx "Is my data secure?".
  security: (
    <p>
      We use bank-level encryption, secure cloud infrastructure, and strict access controls. Your client data and
      transaction documents are never shared or used for training.
    </p>
  ),

  // Deliberately no prices: they changed several times, so this points to the one live source.
  pricing: (
    <>
      <p>
        Current plans and prices are always shown in the{' '}
        <Link href="/#pricing" className={linkClass}>Pricing section</Link> of the home page.
      </p>
      <Callout variant="note">Prices are not repeated here so this page never shows an out-of-date number.</Callout>
    </>
  ),

  // Source: app/contact/page.tsx; default recipient from api/contact/route.ts (CONTACT_TO_EMAIL).
  support: (
    <p>
      Questions? <Link href="/contact" className={linkClass}>Contact the team</Link> or email{' '}
      <a href="mailto:support@leadspot.ai" className={linkClass}>support@leadspot.ai</a>.
    </p>
  ),
};

export default function DocsContent() {
  return (
    <>
      {DOC_SECTIONS.map((s) => (
        <Section key={s.id} id={s.id} title={s.title}>
          {BODY[s.id]}
        </Section>
      ))}
    </>
  );
}
