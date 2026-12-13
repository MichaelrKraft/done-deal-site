'use client';

import { useEffect, useRef, useState } from 'react';
import { DOCS_SECTIONS } from '@/lib/docs-sections';

/** Sidebar TOC (desktop) + collapsible "On this page" (mobile). Scroll-spy via IntersectionObserver. */
export default function Toc() {
  const [active, setActive] = useState(DOCS_SECTIONS[0].id);
  const mobileRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const inView = new Set<string>();
    // Band between the fixed navbar and ~40% down the viewport: the section crossing it is "current".
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inView.add(e.target.id);
          else inView.delete(e.target.id);
        }
        const current = DOCS_SECTIONS.find((s) => inView.has(s.id));
        if (current) setActive(current.id);
      },
      { rootMargin: '-100px 0px -60% 0px' },
    );
    for (const { id } of DOCS_SECTIONS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const list = (
    <ol className="space-y-1">
      {DOCS_SECTIONS.map(({ id, title }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            onClick={() => {
              setActive(id);
              if (mobileRef.current) mobileRef.current.open = false;
            }}
            aria-current={active === id ? 'location' : undefined}
            className={`block border-l-2 py-1.5 pl-3 text-sm transition-colors ${
              active === id
                ? 'border-[#00BEFF] font-semibold text-[#2c2420]'
                : 'border-transparent text-[#7a6e63] hover:text-[#2c2420]'
            }`}
          >
            {title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <details
        ref={mobileRef}
        className="mb-2 rounded-xl border border-[#e8e2d9] bg-[#2c2420]/5 px-4 py-3 md:hidden"
      >
        <summary className="cursor-pointer text-sm font-semibold text-[#2c2420]">On this page</summary>
        <nav aria-label="Documentation sections" className="mt-3">
          {list}
        </nav>
      </details>
      <nav aria-label="Documentation sections" className="sticky top-28 hidden md:block">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#7a6e63]">On this page</p>
        {list}
      </nav>
    </>
  );
}
