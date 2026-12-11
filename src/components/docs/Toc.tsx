'use client';

import { useEffect, useState } from 'react';
import { TOC_ITEMS } from './tocItems';

/**
 * Docs table of contents. Highlights the section currently under the navbar (scroll-spy via
 * IntersectionObserver). Smooth scrolling comes from `scroll-behavior: smooth` in globals.css.
 */
export default function Toc() {
  const [activeId, setActiveId] = useState<string>(TOC_ITEMS[0].id);

  useEffect(() => {
    const sections = TOC_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    // Watch a band from just under the sticky navbar to 45% down the viewport.
    const observer = new IntersectionObserver(
      (entries) => {
        const topmost = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (topmost) setActiveId(topmost.target.id);
      },
      { rootMargin: '-112px 0px -55% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="Documentation sections">
      <ul className="space-y-1 border-l border-[#e8e2d9]">
        {TOC_ITEMS.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={active ? 'location' : undefined}
                className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm transition-colors ${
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
    </nav>
  );
}
