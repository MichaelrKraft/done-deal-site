'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { docsToc } from '@/components/docs/tocEntries';

// A section counts as "current" once its top passes this line (fixed navbar height + breathing room).
const ACTIVE_LINE_PX = 120;

/** Sticky sidebar TOC on desktop, collapsible <details> on mobile, with scroll-spy. Smooth scroll comes from the global `scroll-behavior: smooth`. */
export default function Toc() {
  const [activeId, setActiveId] = useState<string>(docsToc[0].id);

  useEffect(() => {
    const updateActive = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current: string = docsToc[0].id;
      for (const entry of docsToc) {
        const el = document.getElementById(entry.id);
        if (el && (atBottom || el.getBoundingClientRect().top <= ACTIVE_LINE_PX)) current = entry.id;
      }
      setActiveId(current);
    };
    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
    return () => window.removeEventListener('scroll', updateActive);
  }, []);

  // Collapse the mobile <details> after a pick; on desktop there is no <details> ancestor, so this is a no-op.
  const closeMobileMenu = (event: MouseEvent<HTMLAnchorElement>) =>
    event.currentTarget.closest('details')?.removeAttribute('open');

  const links = () => (
    <ol className="space-y-1 text-sm">
      {docsToc.map((entry) => {
        const isActive = entry.id === activeId;
        return (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              onClick={closeMobileMenu}
              aria-current={isActive ? 'location' : undefined}
              className={`block border-l-2 pl-3 py-1 transition-colors ${
                isActive
                  ? 'border-[#00BEFF] text-[#00BEFF] font-semibold'
                  : 'border-transparent text-gray-400 hover:text-white'
              }`}
            >
              {entry.title}
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <>
      <details className="md:hidden mb-6 rounded-xl border border-white/10 bg-white/5 p-4">
        <summary className="cursor-pointer font-semibold">On this page</summary>
        <nav aria-label="Documentation sections" className="mt-3">
          {links()}
        </nav>
      </details>
      <nav aria-label="Documentation sections" className="hidden md:block sticky top-28">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">On this page</p>
        {links()}
      </nav>
    </>
  );
}
