import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import { Github } from '../interactions/BrandIcons';
import { Magnetic } from '../interactions/Magnetic';
import { allProjects, type Project } from '../../data/projects';
import { WorksWheel, type WorksWheelItem } from '@/components/ui/works-wheel';
import { sceneStore } from '../../lib/sceneStore';
import './exhibition.css';

/**
 * Scroll timeline for the five projects. Each project gets a turn (the wheel
 * rotates it to the front) and a dwell (it rests there while you read).
 * Meeting Scribe, the primary project, gets the longest dwell.
 */
const RING_HOLD = 0.04;
const TURN = 0.055;
const FIRST_DWELL = 0.17;
const DWELL_LEN = 0.115;

/** End of the ring hold and [start, end] of each dwell, as progress through the pinned track. */
const { RING_END, DWELLS } = (() => {
  const dwells: [number, number][] = [];
  let t = RING_HOLD + TURN * 1.6; // the ring opening into the drum takes a little longer
  dwells.push([t, (t += FIRST_DWELL)]);
  for (let i = 1; i < 5; i++) {
    t += TURN;
    dwells.push([t, (t += DWELL_LEN)]);
  }
  const k = 1 / t; // normalise so the last dwell ends at 1
  return { RING_END: RING_HOLD * k, DWELLS: dwells.map(([a, b]): [number, number] => [a * k, b * k]) };
})();

/** Scroll → wheel turn (0 ring, 1 first project at the front, … 5 last project). */
const KEYS: [number, number][] = [[0, 0], [RING_END, 0], ...DWELLS.flatMap(([a, b], i): [number, number][] => [[a, i + 1], [b, i + 1]])];

/**
 * Scroll → 3D exhibit position (rig `ex`). Each object arrives
 * with their cards and animate during their dwell: Meeting Scribe's minutes
 * assemble (2 → 3), the car orbits (4 → 4.35), the ball's data draws in
 * (5 → 5.35), TripWise's route draws across its terrain (6 → 6.35), and
 * VentureScope's radar grows in and its signal nodes connect (7 → 7.4).
 */
const EX_KEYS: [number, number][] = [
  [0, 1.2],
  [RING_END, 1.2],
  [DWELLS[0][0], 2.0],
  [DWELLS[0][1], 3.05],
  [DWELLS[1][0], 4.0],
  [DWELLS[1][1], 4.35],
  [DWELLS[2][0], 5.0],
  [DWELLS[2][1], 5.35],
  [DWELLS[3][0], 6.0],
  [DWELLS[3][1], 6.35],
  [DWELLS[4][0], 7.0],
  [1, 7.4],
];

/** Card size and ring tuned with exhibition.css (--pw-card-w must match cardH / cardMaxW). */
const WHEEL_GEOMETRY = { cardH: 0.44, cardMaxW: 0.36, ringR: 0.85, ringMax: 0.5 };

/** Scroll progress at the middle of each project's dwell (for index jumps). */
const DWELL = DWELLS.map(([a, b]) => (a + b) / 2);

const ease = (t: number) => t * t * (3 - 2 * t);
function interp(keys: [number, number][], p: number, smooth = true) {
  for (let i = 1; i < keys.length; i++) {
    const [p1, t1] = keys[i];
    const [p0, t0] = keys[i - 1];
    if (p <= p1) {
      const k = Math.min(1, Math.max(0, (p - p0) / Math.max(1e-6, p1 - p0)));
      return t0 + (t1 - t0) * (smooth ? ease(k) : k);
    }
  }
  return keys[keys.length - 1][1];
}

function Links({ p }: { p: Project }) {
  return (
    <div className="pw-links">
      <Magnetic>
        <Link to={`/work/${p.slug}`} className="btn btn-dark" data-cursor="link">
          View project <ArrowRight className="arrow-r" aria-hidden />
        </Link>
      </Magnetic>
      {p.links.github && (
        <a href={p.links.github} target="_blank" rel="noreferrer" className="btn btn-outline" data-cursor="link" aria-label={`${p.name} on GitHub (opens in a new tab)`}>
          <Github aria-hidden /> GitHub
        </a>
      )}
      {p.links.live && (
        <a href={p.links.live} target="_blank" rel="noreferrer" className="pw-textlink" data-cursor="link">
          Live demo <ArrowUpRight aria-hidden />
        </a>
      )}
      {p.links.privateNote && (
        <span className="pw-private">
          <Lock aria-hidden /> Private repository, walkthrough on request
        </span>
      )}
    </div>
  );
}

/** The front project's details: everything the old exhibit sections carried, compacted. */
function ProjectDetails({ p }: { p: Project }) {
  const primary = p.index === '01';
  return (
    <>
      <p className="pw-meta label">
        <span className="pw-idx chapter-n">{p.index}</span> / 0{allProjects.length} · {p.exhibit.category}
      </p>
      {primary && <span className="pw-badge">Primary project</span>}
      <h3 className={`pw-title${primary ? ' pw-title--primary' : ''}`}>{p.name}</h3>
      <p className="pw-desc pretty">{p.exhibit.description}</p>
      <div className="pw-body">
        <ul className="pw-facts" aria-label="Key features">
          {p.exhibit.keyFacts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        {p.exhibit.stat && (
          <p className="pw-stat">
            <span className="pw-stat-v">{p.exhibit.stat.value}</span>
            <span className="label">{p.exhibit.stat.label}</span>
          </p>
        )}
      </div>
      <ul className="pw-tech" aria-label="Technology">
        {p.exhibit.tech.map((t) => (
          <li key={t} className="chip">
            {t}
          </li>
        ))}
      </ul>
      <Links p={p} />
    </>
  );
}

/**
 * Reserve the tallest project's action row in every card. Some projects wrap a second
 * line (private-repo note, live demo) under the buttons; with the same reserved height
 * everywhere, the buttons sit at the same spot on every card.
 */
function useDeckLinksHeight() {
  const deck = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = deck.current;
    if (!el) return;
    const rows = [...el.querySelectorAll<HTMLElement>('.pw-card--sizer .pw-links')];
    // Natural height from the children's extent: the rows themselves carry the reserved
    // min-height, so their own box would only ever grow.
    const natural = (row: HTMLElement) => {
      const rs = [...row.children].map((c) => c.getBoundingClientRect());
      return rs.length ? Math.max(...rs.map((r) => r.bottom)) - Math.min(...rs.map((r) => r.top)) : 0;
    };
    const measure = () => el.style.setProperty('--pw-links-h', `${Math.ceil(Math.max(...rows.map(natural)))}px`);
    // the deck's width is what changes the wrapping
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return deck;
}

/**
 * Chapter 03. One pinned section: all five projects on a wheel that the page's
 * own scroll turns, with the front project's details beside it. The persistent
 * studio canvas shows through (no section background).
 */
export function ProjectExhibition() {
  const ref = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // The 3D objects are placed from this DOM slot (as viewport fractions, measured
  // against the pinned frame), so they share the card's axis at every size.
  useEffect(() => {
    const slot = slotRef.current;
    const frame = stickyRef.current;
    if (!slot || !frame) return;
    const measure = () => {
      const r = slot.getBoundingClientRect();
      const f = frame.getBoundingClientRect();
      const on = r.width > 0 && r.height > 0;
      sceneStore.slot = {
        on,
        x: (r.left - f.left + r.width / 2) / window.innerWidth,
        y: (r.top - f.top + r.height / 2) / window.innerHeight,
        w: r.width / window.innerWidth,
        h: r.height / window.innerHeight,
      };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(slot);
    ro.observe(frame);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      sceneStore.slot = { ...sceneStore.slot, on: false };
      sceneStore.wheelOut = 1;
    };
  }, []);
  const [turn, setTurn] = useState(0);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  // As the pinned wheel scrolls away, the objects leave with it.
  const { scrollYProgress: leave } = useScroll({ target: ref, offset: ['end end', 'end 55%'] });
  useMotionValueEvent(leave, 'change', (v) => {
    sceneStore.wheelOut = 1 - Math.min(1, Math.max(0, v));
  });
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setTurn(interp(KEYS, v));
    sceneStore.exhibit = interp(EX_KEYS, v, false);
  });

  // Index buttons / arrow keys: scroll the page to that project's dwell.
  const select = useCallback((i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const range = el.offsetHeight - window.innerHeight;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: top + range * DWELL[i], behavior: reduce ? 'auto' : 'smooth' });
  }, []);

  const items: WorksWheelItem[] = allProjects.map((p) => ({ title: p.exhibit.short, image: p.exhibit.cover.src, href: `/work/${p.slug}` }));
  const p = allProjects[active];
  const showDetails = turn > 0.55;
  const deckRef = useDeckLinksHeight();

  return (
    <div id="projects" className="pw" data-stage="5" data-stage-span="3.2" aria-labelledby="projects-title">
      <h2 id="projects-title" className="sr-only">
        Signature projects
      </h2>

      {/* desktop / tablet: pinned, scroll-driven wheel. The wrapper drives scene stage 1 → 5. */}
      <div ref={ref} className="pw-track">
        <div ref={stickyRef} className="pw-sticky">
          <p className="label pw-tag">
            <span className="pw-idx chapter-n">03</span> / Signature projects · keep scrolling to turn
          </p>
          <div
            className="pw-stage"
            onClickCapture={(e) => {
              // Card links are plain <a>; keep navigation inside the app.
              const a = (e.target as HTMLElement).closest('a');
              const href = a?.getAttribute('href');
              if (href?.startsWith('/')) {
                e.preventDefault();
                navigate(href);
              }
            }}
          >
            <WorksWheel
              items={items}
              label="Five projects"
              action="View project"
              turn={turn}
              onActiveChange={setActive}
              onSelect={select}
              hideTitle
              geometry={WHEEL_GEOMETRY}
              className="pw-wheel bg-transparent"
            />
          </div>
          {/* the 3D object's column: measured, never painted */}
          <div ref={slotRef} className="pw-slot" aria-hidden />
          <div className="pw-panel" aria-live="polite">
            {/* Every card is the same size: all five are laid out invisibly in one grid
                cell, so the cell is as tall as the longest, and the live card fills it. */}
            <div ref={deckRef} className="pw-deck">
              {allProjects.map((proj) => (
                <div key={proj.slug} className="pw-card pw-card--sizer" aria-hidden inert>
                  <ProjectDetails p={proj} />
                </div>
              ))}
              <AnimatePresence mode="wait">
                {showDetails && (
                  <motion.div
                    key={p.slug}
                    className="pw-card pw-card--live glass"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
                    exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
                  >
                    <ProjectDetails p={p} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* phones: a plain list; the wheel's cards are too small in portrait */}
      <ol className="pw-list">
        <li className="pw-list-head">
          <p className="label">
            <span className="pw-idx chapter-n">03</span> / Signature projects
          </p>
        </li>
        {allProjects.map((proj) => (
          <li key={proj.slug} className="pw-item glass">
            <Link to={`/work/${proj.slug}`} className="pw-cover" tabIndex={-1} aria-hidden>
              <img src={proj.exhibit.cover.src} alt="" loading="lazy" />
            </Link>
            <div className="pw-item-body">
              <ProjectDetails p={proj} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
