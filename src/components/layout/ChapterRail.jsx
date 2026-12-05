import { useEffect, useState } from 'react';
import { CHAPTER_LINKS } from '../../constants/navigation.js';
import { scrollToTarget } from '../../hooks/useScrollProgress.js';

export function ChapterRail() {
  const [active, setActive] = useState(0);
  const [show, setShow] = useState(true);

  useEffect(() => {
    const onScroll = () => {
      const mid = window.innerHeight * 0.5;
      let idx = -1;
      CHAPTER_LINKS.forEach(({ id }, i) => {
        const el = document.querySelector(id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top < mid && rect.bottom > mid) idx = i;
      });
      setShow(idx >= 0);
      if (idx >= 0) setActive(idx);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <aside className={`chapter-rail ${show ? 'on' : ''}`} aria-label="Story chapters">
      {CHAPTER_LINKS.map(({ id, label }, i) => (
        <button
          key={id}
          type="button"
          className={i === active ? 'active' : ''}
          onClick={() => scrollToTarget(id)}
        >
          <span className="lbl">{label}</span>
        </button>
      ))}
    </aside>
  );
}
