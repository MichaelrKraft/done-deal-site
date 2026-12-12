'use client';

import { useEffect, useState, MouseEvent } from 'react';

// Must match the Section ids rendered in src/app/docs/page.tsx.
const TOC_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'getting-started', label: 'Getting Started' },
  { id: 'daily-workflow', label: 'Your Daily Workflow' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'deadlines', label: 'Deadlines & Calendar' },
  { id: 'documents', label: 'Documents & Forms' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'parties', label: 'Parties & Communication' },
  { id: 'compliance', label: 'Compliance' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'security', label: 'Security & Privacy' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'support', label: 'Support & FAQ' },
];

// A section counts as current once its top passes just below the fixed navbar.
const ACTIVE_OFFSET_PX = 120;

/** Finds the section the reader is currently in; the last one wins at page bottom. */
function currentSectionId(): string {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  if (atBottom) return TOC_ITEMS[TOC_ITEMS.length - 1].id;
  let current = TOC_ITEMS[0].id;
  for (const { id } of TOC_ITEMS) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= ACTIVE_OFFSET_PX) current = id;
  }
  return current;
}

/** Docs table of contents: sticky sidebar on desktop, collapsible <details> on mobile, with scroll-spy. */
export default function Toc() {
  const [activeId, setActiveId] = useState(TOC_ITEMS[0].id);

  useEffect(() => {
    const onScroll = () => setActiveId(currentSectionId());
    window.addEventListener('scroll', onScroll, { passive: true });
    const frame = requestAnimationFrame(onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Smooth scrolling comes from `html { scroll-behavior: smooth }` in globals.css.
  const closeMobileMenu = (e: MouseEvent<HTMLAnchorElement>) => {
    e.currentTarget.closest('details')?.removeAttribute('open');
  };

  const links = (
    <ul className="space-y-1">
      {TOC_ITEMS.map(({ id, label }) => {
        const active = id === activeId;
        return (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={closeMobileMenu}
              aria-current={active ? 'location' : undefined}
              className={`block border-l-2 pl-3 py-1 text-sm transition-colors ${
                active
                  ? 'border-[#00BEFF] text-[#00BEFF] font-semibold'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              {label}
            </a>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <details className="md:hidden rounded-xl border border-white/10 bg-white/5 p-4">
        <summary className="cursor-pointer font-semibold">On this page</summary>
        <nav aria-label="Documentation sections" className="mt-3">
          {links}
        </nav>
      </details>
      <nav aria-label="Documentation sections" className="hidden md:block sticky top-28">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">On this page</p>
        {links}
      </nav>
    </>
  );
}
