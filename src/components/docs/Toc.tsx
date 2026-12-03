'use client';

import { useEffect, useState } from 'react';

export interface TocItem {
  id: string;
  label: string;
}

/**
 * Docs table of contents: sticky sidebar from 768px up, collapsible `<details>` below.
 * Scroll-spy marks the section nearest the top of the viewport with `aria-current`.
 * Smooth scrolling comes from the global `scroll-behavior` rule (off under reduced motion).
 */
export default function Toc({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id);

  useEffect(() => {
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // First section (in page order) inside the band near the top wins.
        const first = items.find((item) => visible.has(item.id));
        if (first) setActiveId(first.id);
      },
      // Top inset clears the 112px scroll-mt-28 offset so an anchor jump highlights its own section.
      { rootMargin: '-120px 0px -60% 0px' },
    );
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

  const links = (closeDetails: boolean) => (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={closeDetails ? (e) => e.currentTarget.closest('details')?.removeAttribute('open') : undefined}
              aria-current={active ? 'location' : undefined}
              className={`block border-l-2 py-1.5 pl-3 text-sm transition-colors ${
                active
                  ? 'border-[#00BEFF] font-semibold text-[#2c2420]'
                  : 'border-transparent text-[#7a6e63] hover:text-[#2c2420]'
              }`}
            >
              {item.label}
            </a>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <details className="rounded-xl border border-[#e8e2d9] bg-white/60 p-4 md:hidden">
        <summary className="cursor-pointer font-semibold text-[#2c2420]">On this page</summary>
        <nav aria-label="Documentation sections" className="mt-3">
          {links(true)}
        </nav>
      </details>
      <aside className="hidden md:block">
        <nav aria-label="Documentation sections" className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#7a6e63]">On this page</p>
          {links(false)}
        </nav>
      </aside>
    </>
  );
}
