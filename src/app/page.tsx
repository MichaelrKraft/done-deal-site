import type { Metadata } from 'next';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import Hero from '@/components/sections/Hero';
import Partners from '@/components/sections/Partners';
import Problem from '@/components/sections/Problem';
import Benefits from '@/components/sections/Benefits';
import TCNotepad from '@/components/sections/TCNotepad';
import HowItWorks from '@/components/sections/HowItWorks';
import Stats from '@/components/sections/Stats';
import ROICalculator from '@/components/sections/ROICalculator';
import Pricing from '@/components/sections/Pricing';
import Comparison from '@/components/sections/Comparison';
import FeatureCards from '@/components/sections/FeatureCards';
import VoiceDemo from '@/components/sections/VoiceDemo';
import FinalCTA from '@/components/sections/FinalCTA';
import FAQ from '@/components/sections/FAQ';
import { faqs, faqPageJsonLd, jsonLdString } from '@/components/sections/faqs';

// Canonical is set per page, not in the root layout, so other routes do not inherit "/".
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default function Home() {
  return (
    <div className="theme-light min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(faqPageJsonLd(faqs)) }}
      />
      <Navbar />
      <main>
        <Hero />
        <VoiceDemo />
        <Partners />
        <Problem />
        <Benefits />
        <TCNotepad />
        <HowItWorks />
        <Stats />
        <ROICalculator />
        <Pricing />
        <Comparison />
        <FAQ />
        <FeatureCards />
        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
