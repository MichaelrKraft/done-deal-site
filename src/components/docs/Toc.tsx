'use client';

import { useEffect, useState } from 'react';
import { DOC_SECTIONS } from './sections';

function List({ active, onPick }: { active: string; onPick?: () => void }) {
  return (
    <ul className="space-y-1">
      {DOC_SECTIONS.map((s) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            onClick={onPick}
            aria-current={active === s.id ? 'location' : undefined}
            className={`block border-l-2 py-1 pl-3 text-sm transition-colors ${
              active === s.id
                ? 'border-[#00BEFF] font-semibold text-[#2c2420]'
                : 'border-transparent text-[#7a6e63] hover:text-[#2c2420]'
            }`}
          >
            {s.title}
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function Toc() {
  const [active, setActive] = useState<string>(DOC_SECTIONS[0].id);
  const [open, setOpen] = useState(false);

  // Scroll-spy: the last section whose top has passed the navbar is current; the last one wins at page bottom
  // (a short final section can never reach the top).
  useEffect(() => {
    const onScroll = () => {
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let current: string = DOC_SECTIONS[0].id;
      for (const s of DOC_SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= 140) current = s.id;
      }
      setActive(atBottom ? DOC_SECTIONS[DOC_SECTIONS.length - 1].id : current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <details
        open={open}
        onToggle={(e) => setOpen(e.currentTarget.open)}
        className="mb-8 rounded-lg border border-[#e8e2d9] bg-white/60 px-4 py-3 lg:hidden"
      >
        <summary className="cursor-pointer text-sm font-semibold text-[#2c2420]">On this page</summary>
        <nav aria-label="Documentation sections" className="mt-3">
          <List active={active} onPick={() => setOpen(false)} />
        </nav>
      </details>
      <nav aria-label="Documentation sections" className="sticky top-28 hidden max-h-[calc(100vh-8rem)] overflow-y-auto lg:block">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#7a6e63]">On this page</p>
        <List active={active} />
      </nav>
    </>
  );
}
