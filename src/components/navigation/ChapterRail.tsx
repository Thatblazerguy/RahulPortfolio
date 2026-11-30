import { useEffect, useRef, useState } from 'react';
import { chapters } from '../../data/social';
import { getNavTarget, scrollToId } from '../../lib/scroll';

/**
 * Six-chapter progress indicator. Desktop: a vertical rail on the right edge.
 * Phone: a thin progress line at the very top. Never hides content.
 */
export function ChapterRail() {
  const [active, setActive] = useState(0);
  const fill = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    // ≤860px the rail is hidden (dock.css): only the top progress line needs updating.
    const narrow = window.matchMedia('(max-width: 860px)');
    const measure = () => {
      raf = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      const p = Math.min(1, y / max);
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      if (narrow.matches) return;
      let idx = 0;
      chapters.forEach((c, i) => {
        const el = c.hash === 'top' ? document.body : document.getElementById(c.hash);
        if (!el) return;
        const top = c.hash === 'top' ? 0 : el.getBoundingClientRect().top + y;
        if (y + vh * 0.45 >= top) idx = i;
      });
      // while a nav click is scrolling, the rail shows the destination chapter
      const target = getNavTarget();
      // (a target that isn't a chapter, like Contact, belongs to the last chapter before it)
      let locked = -1;
      if (target) {
        const at = (h: string) => (h === 'top' ? 0 : (document.getElementById(h)?.getBoundingClientRect().top ?? Infinity) + y);
        const goal = at(target);
        chapters.forEach((c, i) => {
          if (at(c.hash) <= goal + 1) locked = i;
        });
      }
      setActive(locked >= 0 ? locked : idx);
      // fill between chapter ticks: chapter index + progress through it
      const next = chapters[idx + 1] ? document.getElementById(chapters[idx + 1].hash) : null;
      const cur = chapters[idx].hash === 'top' ? 0 : (document.getElementById(chapters[idx].hash)?.getBoundingClientRect().top ?? 0) + y;
      const end = next ? next.getBoundingClientRect().top + y : max + vh;
      const local = Math.min(1, Math.max(0, (y + vh * 0.45 - cur) / Math.max(1, end - cur)));
      if (fill.current) fill.current.style.transform = `scaleY(${(idx + local) / (chapters.length - 1 + 1)})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <>
      <nav className="rail" aria-label="Chapters">
        <span className="rail-track" aria-hidden>
          <span ref={fill} className="rail-fill" />
        </span>
        <ol>
          {chapters.map((c, i) => (
            <li key={c.hash}>
              <a
                href={c.hash === 'top' ? '/' : `#${c.hash}`}
                className="rail-item"
                aria-current={active === i ? 'step' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId(c.hash);
                }}
                data-cursor="link"
              >
                <span className="rail-label">{c.label}</span>
                <span className="rail-n">{c.n}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <span className="topline" aria-hidden>
        <span ref={bar} />
      </span>
    </>
  );
}
