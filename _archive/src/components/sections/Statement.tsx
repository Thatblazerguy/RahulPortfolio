import { useRef } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';

const TEXT =
  'I explore multiple disciplines, but my strongest interest lies in designing and building exceptional digital products.';
const EMPHASIS = new Set(['designing', 'building', 'exceptional']);

function Word({ word, range, progress }: { word: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, (v) => 0.14 + 0.86 * Math.min(1, Math.max(0, (v - range[0]) / (range[1] - range[0]))));
  const clean = word.replace(/[.,]/g, '');
  return (
    <motion.span style={{ opacity }} className={EMPHASIS.has(clean) ? 'serif statement-em' : undefined}>
      {word}{' '}
    </motion.span>
  );
}

/**
 * Sequence 02 — The transformation.
 * While this passes, the camera slips between the fins (data-stage="2").
 * Words light up with scroll; the full sentence is always in the DOM.
 */
export function Statement() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
  const words = TEXT.split(' ');
  const disciplines = ['UI/UX design', 'Interaction design', 'Frontend engineering', 'Product thinking', 'AI & automation', 'Data visualisation'];

  return (
    <section ref={ref} className="statement section" data-stage="2" aria-label="Positioning statement">
      <div className="shell grid-12">
        <div className="statement-tag">
          <span className="label">
            <span className="idx">01</span> / Positioning
          </span>
          <span className="label statement-line">Design-first. Engineering-backed.</span>
        </div>
        <p className="statement-text h2 balance" aria-label={TEXT}>
          <span aria-hidden>
            {words.map((w, i) => (
              <Word key={i} word={w} progress={scrollYProgress} range={[i / words.length, Math.min(1, (i + 2) / words.length)]} />
            ))}
          </span>
        </p>
        <ul className="statement-list" aria-label="Disciplines">
          {disciplines.map((d, i) => (
            <li key={d} className="label">
              <span className="idx">{String(i + 1).padStart(2, '0')}</span> {d}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
