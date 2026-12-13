// Source copy: src/lib/faqs.ts (full FAQ), src/components/sections/Pricing.tsx (24/7 Support),
// src/components/layout/Navbar.tsx (sign-in URL), src/app/api/contact/route.ts (support email default).
import Link from 'next/link';
import { faqs } from '@/lib/faqs';

export default function Support() {
  return (
    <>
      <p>24/7 support is included with every plan. Reach the team any of these ways:</p>
      <ul className="list-disc space-y-1 pl-6">
        <li>
          <Link href="/contact" className="font-medium text-[#007aa3] underline">
            Contact form
          </Link>
        </li>
        <li>
          Email{' '}
          <a href="mailto:support@leadspot.ai" className="font-medium text-[#007aa3] underline">
            support@leadspot.ai
          </a>
        </li>
        <li>
          Already a customer?{' '}
          <a href="https://app.done-deal.info/login" className="font-medium text-[#007aa3] underline">
            Sign in
          </a>
        </li>
      </ul>
      <h3 className="pt-2 text-xl font-semibold text-[#2c2420]">Frequently asked questions</h3>
      <div className="space-y-2">
        {faqs.map((faq) => (
          <details key={faq.question} className="rounded-lg border border-[#e8e2d9] bg-[#2c2420]/5 px-4 py-3">
            <summary className="cursor-pointer font-semibold text-[#2c2420]">{faq.question}</summary>
            <p className="mt-2">{faq.answer}</p>
          </details>
        ))}
      </div>
    </>
  );
}
