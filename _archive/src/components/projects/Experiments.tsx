import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { experiments } from '../../data/projects';
import { Reveal } from '../interactions/Reveal';

/** Smaller experimental gallery: editorial rows with a cursor-following preview. */
export function Experiments() {
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 28 });
  const sy = useSpring(y, { stiffness: 260, damping: 28 });

  const onMove = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  const img = hover !== null ? experiments[hover].image : undefined;

  return (
    <div className="experiments" aria-labelledby="exp-title">
      <div className="experiments-head">
        <h3 id="exp-title" className="h3">
          Other <span className="serif">experiments</span>
        </h3>
        <p className="muted">Smaller builds, early versions and side quests.</p>
      </div>

      <div ref={box} className="exp-list" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        {experiments.map((e, i) => (
          <Reveal key={e.name} delay={i * 0.05} className="exp-row-wrap">
            <a
              href={e.live ?? e.href}
              target="_blank"
              rel="noreferrer"
              className="exp-row"
              onPointerEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              data-cursor={e.image ? 'view' : 'link'}
              data-cursor-label={e.live ? 'Visit' : 'Code'}
            >
              <span className="exp-name">{e.name}</span>
              <span className="exp-blurb">{e.blurb}</span>
              <span className="exp-tags">
                {e.tags.map((t) => (
                  <span key={t} className="chip">
                    {t}
                  </span>
                ))}
              </span>
              <span className="exp-go" aria-hidden>
                <ArrowUpRight size={18} />
              </span>
              <span className="sr-only">{e.live ? '(opens live site in a new tab)' : '(opens repository in a new tab)'}</span>
              {e.image && <img className="exp-thumb" src={e.image.src} alt="" loading="lazy" />}
            </a>
          </Reveal>
        ))}

        <AnimatePresence>
          {img && (
            <motion.div
              className="exp-preview frame"
              style={{ x: sx, y: sy }}
              initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden
            >
              <img key={img.src} src={img.src} alt="" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
