import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { stages } from '../../data/philosophy';
import { RevealLines } from '../interactions/Reveal';
import { ProcessVisual } from './ProcessVisual';

/**
 * Sequence 04 — Design philosophy.
 * Scroll-responsive: each stage's text block activates as it crosses the
 * centre of the viewport; the sticky visual morphs to match. Stage buttons
 * also work by click / keyboard (arrow keys move between them).
 */
export function Philosophy() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        });
      },
      { rootMargin: '-48% 0px -48% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const goTo = (i: number) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    refs.current[i]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    setActive(i);
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const n = Math.min(stages.length - 1, i + 1);
      tabs.current[n]?.focus();
      goTo(n);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const n = Math.max(0, i - 1);
      tabs.current[n]?.focus();
      goTo(n);
    }
  };

  const s = stages[active];

  return (
    <section id="design" className="philosophy section" data-stage="4" aria-labelledby="design-title">
      <div className="shell">
        <div className="section-tag label">
          <span className="idx">03</span> / Design philosophy
        </div>

        <RevealLines
          as="h2"
          className="h2 philosophy-title balance"
          lines={[
            <span key="1" id="design-title">
              Good design is not decoration.
            </span>,
            <span key="2" className="dim">
              It is how complexity
            </span>,
            <span key="3">
              becomes <span className="serif">clarity.</span>
            </span>,
          ]}
        />

        <div className="process">
          <div className="process-steps">

            {stages.map((st, i) => (
              <article
                key={st.id}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                data-i={i}
                className="process-step"
                data-active={active === i}
                aria-labelledby={`stage-${st.id}`}
              >
                <span className="process-n mono">{st.n} / 06</span>
                <h3 id={`stage-${st.id}`} className="process-title">
                  {st.title}
                  <span className="serif"> — {st.verb.toLowerCase()}</span>
                </h3>
                <p className="process-body pretty">{st.body}</p>
                <ul className="process-covers">
                  {st.covers.map((c) => (
                    <li key={c} className="chip">
                      {c}
                    </li>
                  ))}
                </ul>
                <p className="process-practice">
                  <span className="label">In practice</span>
                  {st.practice}
                </p>
              </article>
            ))}
          </div>

          <div className="process-visual-wrap">
            <div className="process-visual glass">
              <div className="process-tabs" role="toolbar" aria-label="Design process stages">
              {stages.map((st, i) => (
                <button
                  key={st.id}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  className="process-tab"
                  aria-pressed={active === i}
                  onClick={() => goTo(i)}
                  onKeyDown={(e) => onKey(e, i)}
                  data-cursor="link"
                >
                  <span className="mono">{st.n}</span>
                  <span>{st.title}</span>
                </button>
              ))}
            </div>

              <div className="process-visual-head">
                <span className="label">
                  {s.n} — {s.title}
                </span>
                <span className="process-meter">
                  {stages.map((_, i) => (
                    <i key={i} data-on={i <= active} />
                  ))}
                </span>
              </div>
              <div aria-hidden>
                <ProcessVisual stage={active} />
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={s.id}
                  className="process-visual-caption serif"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4 }}
                >
                  {s.verb}.
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
