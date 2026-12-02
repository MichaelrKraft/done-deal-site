'use client';

import { useEffect, useState } from 'react';

export interface TocItem {
  id: string;
  label: string;
}

/** Heading top (px from viewport top) at which a section counts as "current"; clears the fixed navbar. */
const ACTIVE_OFFSET = 140;

/**
 * Returns the id of the last heading that has scrolled past the navbar offset.
 * At the very bottom of the page the last id wins, since short final sections never reach the offset.
 */
function findActiveId(ids: string[]): string {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  if (atBottom) return ids[ids.length - 1] ?? '';
  let active = ids[0] ?? '';
  for (const id of ids) {
    const el = document.getElementById(id);
    if (el && el.getBoundingClientRect().top <= ACTIVE_OFFSET) active = id;
  }
  return active;
}

/**
 * Docs table of contents with scroll-spy. Sticky sidebar on desktop,
 * collapsible <details> on mobile (<768px). Smooth scroll comes from the global `scroll-behavior: smooth`.
 */
export default function Toc({ items }: { items: TocItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? '');

  useEffect(() => {
    const ids = items.map((item) => item.id);
    const onScroll = () => setActiveId(findActiveId(ids));
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);

  const list = (
    <ul className="space-y-1 text-sm">
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={isActive ? 'location' : undefined}
              className={`block border-l-2 py-1.5 pl-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00BEFF] ${
                isActive
                  ? 'border-[#00BEFF] font-semibold text-white'
                  : 'border-transparent text-gray-400 hover:text-white'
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
    <nav aria-label="Documentation contents" className="md:sticky md:top-28 md:self-start">
      <details className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 md:hidden">
        <summary className="cursor-pointer font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00BEFF]">
          On this page
        </summary>
        <div className="mt-3">{list}</div>
      </details>
      <div className="hidden md:block">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#00BEFF]">On this page</p>
        {list}
      </div>
    </nav>
  );
}
