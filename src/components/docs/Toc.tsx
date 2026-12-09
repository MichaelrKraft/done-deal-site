'use client';

import { useEffect, useState } from 'react';
import { DOC_SECTIONS, pickActiveSection } from './docSections';

// Navbar is h-20 on desktop; a section counts as active once its top passes just below it.
const SPY_OFFSET = 120;

/** Reads each section's position and returns the id of the one currently in view. */
function readActiveSection(): string | null {
  const positions = DOC_SECTIONS.flatMap(({ id }) => {
    const el = document.getElementById(id);
    return el ? [{ id, top: el.getBoundingClientRect().top }] : [];
  });
  return pickActiveSection(positions, SPY_OFFSET);
}

/** Docs table of contents: sticky sidebar on desktop, collapsible <details> on mobile, with scroll-spy. */
export default function Toc() {
  const [activeId, setActiveId] = useState<string>(DOC_SECTIONS[0].id);

  useEffect(() => {
    const onScroll = () => {
      const id = readActiveSection();
      if (id) setActiveId(id);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = (
    <ul className="space-y-1 text-sm">
      {DOC_SECTIONS.map(({ id, title }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={activeId === id ? 'location' : undefined}
            className={`block rounded-md px-3 py-1.5 transition-colors ${
              activeId === id
                ? 'bg-[#00BEFF]/10 text-[#00BEFF] font-semibold'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <details className="md:hidden mb-8 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
        <summary className="cursor-pointer font-semibold text-white">On this page</summary>
        <nav aria-label="Documentation sections" className="mt-3">
          {links}
        </nav>
      </details>
      <aside className="hidden md:block w-60 shrink-0">
        <nav aria-label="Documentation sections" className="sticky top-28">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500">On this page</p>
          {links}
        </nav>
      </aside>
    </>
  );
}
