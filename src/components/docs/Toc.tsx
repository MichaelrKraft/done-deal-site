'use client';

import { useEffect, useState } from 'react';
import type { DocSection } from './content';

/** Table of contents with scroll-spy. Renders as a collapsible <details> below md, sticky sidebar above. */
export default function Toc({ sections }: { sections: Pick<DocSection, 'id' | 'title'>[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? '');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-80px 0px -65% 0px' },
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [sections]);

  const links = (
    <ul className="space-y-1">
      {sections.map((s) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            aria-current={active === s.id ? 'true' : undefined}
            className={`block rounded px-3 py-1.5 text-sm transition-colors ${
              active === s.id ? 'text-[#0099cc] font-semibold bg-[#00BEFF]/10' : 'text-gray-400 hover:text-white'
            }`}
          >
            {s.title}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <nav aria-label="Documentation contents">
      <details className="md:hidden mb-8 rounded-lg border border-white/10 p-3">
        <summary className="cursor-pointer font-semibold">On this page</summary>
        <div className="mt-3">{links}</div>
      </details>
      <div className="hidden md:block sticky top-28">{links}</div>
    </nav>
  );
}
