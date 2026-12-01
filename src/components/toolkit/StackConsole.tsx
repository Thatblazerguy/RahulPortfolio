import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  siC,
  siCplusplus,
  siCss,
  siD3,
  siExpress,
  siGit,
  siGithub,
  siHtml5,
  siJavascript,
  siMake,
  siMongodb,
  siMysql,
  siNodedotjs,
  siOpenjdk,
  siPostgresql,
  siPython,
  siReact,
  siSqlite,
  siSupabase,
  siTailwindcss,
  siVite,
  type SimpleIcon,
} from 'simple-icons';
import snapshot from '../../data/contributions.json';
import { lanes, practices } from '../../data/stack';
import { socials } from '../../data/social';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Chapter 05's toolkit: one pane of liquid glass. On top, the real GitHub
 * contribution calendar (fetched live, build-time snapshot as fallback); below,
 * the stack sorted by use, each use a glass tube the tools flow through.
 */

// Java uses the OpenJDK mark (Simple Icons dropped Java's). Tools without a mark render as text.
const ICONS: Record<string, SimpleIcon> = {
  React: siReact,
  Vite: siVite,
  'Tailwind CSS': siTailwindcss,
  HTML: siHtml5,
  CSS: siCss,
  'D3.js': siD3,
  Python: siPython,
  JavaScript: siJavascript,
  Java: siOpenjdk,
  C: siC,
  'C++': siCplusplus,
  'Node.js': siNodedotjs,
  Express: siExpress,
  Git: siGit,
  GitHub: siGithub,
  PostgreSQL: siPostgresql,
  MySQL: siMysql,
  SQLite3: siSqlite,
  MongoDB: siMongodb,
  Supabase: siSupabase,
  'Make.com': siMake,
};

type Day = { date: string; count: number; level: number };
type Contributions = { user: string; total: number; fetchedAt: string; days: Day[] };

/**
 * The live calendar from /api/contributions (a Vercel function; a Vite middleware in dev).
 * Starts on the build-time snapshot so the grid never renders empty, then swaps in fresh data.
 */
function useContributions() {
  const [data, setData] = useState<Contributions>(snapshot as Contributions);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10_000);
    fetch('/api/contributions', { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Contributions) => {
        if (!Array.isArray(d?.days) || d.days.length < 300) return;
        setData(d);
        setLive(true);
      })
      .catch(() => {}) // keep the snapshot
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, []);
  return { data, live };
}

const CELL_MIN = 10; // px: below this the grid stops reading as squares
const GAP = 5;
const MIN_BEADS = 16; // one pass of a tube is wider than any tube, so the wrap never shows a gap

/* Motion constants (Apple's fluid-interface model, see the apple-design skill):
   the tube's speed eases toward its target like scroll deceleration (rate ≈ 0.998/ms,
   a time constant of ~0.5s), so hover glides to a stop and a flick coasts back to cruise. */
const TAU = 0.5; // s
const DRAG_SLOP = 6; // px of hysteresis before a press becomes a drag
const LIGHT_TAU = 0.14; // s, the specular light trails the pointer slightly, like a real reflection

const fmt = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const describe = (d: Day) => `${d.count === 0 ? 'No' : d.count} contribution${d.count === 1 ? '' : 's'} · ${fmt.format(new Date(d.date))}`;

/** Days → Sunday-first week columns, padding the first week so rows line up with weekdays. */
function toWeeks(days: Day[]) {
  const weeks: (Day | null)[][] = [];
  let week: (Day | null)[] = Array(new Date(days[0].date).getUTCDay()).fill(null);
  for (const d of days) {
    week.push(d);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) weeks.push([...week, ...Array(7 - week.length).fill(null)]);
  return weeks;
}

/** Brand colour on hover, unless it's too pale to read on white glass. */
function brand(hex: string) {
  const n = parseInt(hex, 16);
  const l = 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
  return l > 190 ? 'var(--ink)' : `#${hex}`;
}

const fill = <T,>(xs: T[]) => Array.from({ length: Math.ceil(MIN_BEADS / xs.length) }, () => xs).flat();

/**
 * One use-case lane: tools flowing through a channel in the glass.
 * Not a CSS loop: speed is a value that eases (hover glides to a stop instead of
 * freezing), and the channel can be grabbed 1:1, scrubbed and flicked; the flick's
 * velocity carries over and decays back to cruising speed.
 */
const Tube = memo(function Tube({ tools, cruise }: { tools: string[]; cruise: number }) {
  const clip = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const box = clip.current;
    const el = track.current;
    if (!box || !el) return;

    let x = 0;
    let v = reduce ? 0 : cruise;
    let hovered = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    let drag: { id: number; x0: number; pos0: number; active: boolean; hist: { t: number; x: number }[] } | null = null;

    // Half the track is one full pass of the beads. Measured on resize, never in the
    // frame loop: reading scrollWidth there would force a style + layout pass per tube per frame.
    let h = el.scrollWidth / 2;
    const ro = new ResizeObserver(() => (h = el.scrollWidth / 2));
    ro.observe(el);
    // keep x in (-half, 0]: the second copy of the beads covers the seam
    const wrap = (p: number) => (h ? ((p % h) - h) % h : p);
    const paint = () => (el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`);

    const tick = (t: number) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0);
      last = t;
      if (!drag?.active) {
        const want = hovered || reduce ? 0 : cruise;
        v += (want - v) * (1 - Math.exp(-dt / TAU));
        x = wrap(x + v * dt);
        paint();
      }
      raf = visible || drag ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) run();
    });
    io.observe(box);

    const enter = (e: PointerEvent) => e.pointerType === 'mouse' && (hovered = true);
    const leave = (e: PointerEvent) => e.pointerType === 'mouse' && (hovered = false);
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x0: e.clientX, pos0: x, active: false, hist: [{ t: e.timeStamp, x: e.clientX }] };
      run();
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0;
      if (!drag.active) {
        if (Math.abs(dx) < DRAG_SLOP) return;
        drag.active = true;
        drag.x0 = e.clientX; // start tracking from here so the slop doesn't cause a jump
        drag.pos0 = x;
        box.setPointerCapture(e.pointerId);
        box.dataset.dragging = '';
      }
      // 1:1 with the finger, from wherever the channel was when it was grabbed
      x = wrap(drag.pos0 + (e.clientX - drag.x0));
      paint();
      drag.hist.push({ t: e.timeStamp, x: e.clientX });
      while (drag.hist.length > 2 && e.timeStamp - drag.hist[0].t > 100) drag.hist.shift();
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.active) {
        const a = drag.hist[0];
        const b = drag.hist[drag.hist.length - 1];
        const fling = b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0;
        // hand the release velocity to the coast (none with reduced motion)
        v = reduce ? 0 : Math.max(-4000, Math.min(4000, fling));
        if (e.type === 'pointercancel') v = reduce ? 0 : cruise;
      }
      delete box.dataset.dragging;
      drag = null;
    };

    box.addEventListener('pointerenter', enter);
    box.addEventListener('pointerleave', leave);
    box.addEventListener('pointerdown', down);
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', up);
    box.addEventListener('pointercancel', up);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      box.removeEventListener('pointerenter', enter);
      box.removeEventListener('pointerleave', leave);
      box.removeEventListener('pointerdown', down);
      box.removeEventListener('pointermove', move);
      box.removeEventListener('pointerup', up);
      box.removeEventListener('pointercancel', up);
    };
  }, [cruise, reduce]);

  return (
    <div className="sc-tube" aria-hidden>
      <div ref={clip} className="sc-tube-clip">
        <ul ref={track} className="sc-track">
          {[...fill(tools), ...fill(tools)].map((t, k) => {
            const icon = ICONS[t];
            return (
              <li
                key={k}
                className={icon ? 'sc-bead' : 'sc-bead sc-bead--text'}
                title={t}
                style={icon ? { ['--brand' as string]: brand(icon.hex) } : undefined}
              >
                {icon ? (
                  <>
                    <svg viewBox="0 0 24 24">
                      <path d={icon.path} />
                    </svg>
                    {/* the brand-colour copy fades in over the ink one: an opacity crossfade
                        is composited, where transitioning `fill` repainted the moving track every frame */}
                    <svg viewBox="0 0 24 24" className="sc-bead-lit">
                      <path d={icon.path} />
                    </svg>
                  </>
                ) : (
                  t
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
});

/**
 * Specular light for the pane. It trails the pointer through a critically damped
 * follow (no overshoot), and settles back to the top-left "window" when the pointer
 * leaves, so the glass always reads as lit from somewhere.
 */
function useSpecular(
  pane: React.RefObject<HTMLDivElement | null>,
  sheen: React.RefObject<HTMLElement | null>,
  rim: React.RefObject<HTMLElement | null>,
  reduce: boolean,
) {
  useEffect(() => {
    const el = pane.current;
    if (!el) return;
    const rest = () => ({ x: el.clientWidth * 0.18, y: -el.clientHeight * 0.04 });
    let cur = rest();
    let target = cur;
    let raf = 0;
    let last = 0;
    // Each light is a centred, pre-drawn radial gradient on its own layer, so following
    // the pointer is a compositor-only translate: no style recalc, no repaint.
    const paint = () => {
      for (const n of [sheen.current, rim.current]) {
        if (n) n.style.transform = `translate3d(${cur.x.toFixed(1)}px,${cur.y.toFixed(1)}px,0)`;
      }
    };
    const tick = (t: number) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0);
      last = t;
      const k = 1 - Math.exp(-dt / LIGHT_TAU);
      cur = { x: cur.x + (target.x - cur.x) * k, y: cur.y + (target.y - cur.y) * k };
      paint();
      raf = Math.hypot(target.x - cur.x, target.y - cur.y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    const go = () => {
      if (reduce) {
        cur = target;
        paint();
        return;
      }
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      target = { x: e.clientX - r.left, y: e.clientY - r.top };
      go();
    };
    const leave = () => {
      target = rest();
      go();
    };
    paint();
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [pane, sheen, rim, reduce]);
}

/**
 * The contribution cells. Memoised and handler-free: hover is read by one delegated
 * listener on the grid, so pointing at a day never re-renders 370 cells.
 */
const Cells = memo(function Cells({ weeks }: { weeks: (Day | null)[][] }) {
  return (
    <>
      {weeks.map((week, c) =>
        week.map((d, r) => (
          <span
            key={`${c}-${r}`}
            className="sc-cell"
            data-level={d ? d.level : undefined}
            data-empty={!d || undefined}
            data-c={d ? c : undefined}
            data-r={d ? r : undefined}
            style={{ gridColumn: c + 1, gridRow: r + 1, ['--d' as string]: `${200 + c * 12 + r * 20}ms` }}
          />
        )),
      )}
    </>
  );
});

export function StackConsole() {
  const gh = socials.find((s) => s.id === 'github')!;
  const { data, live } = useContributions();
  const weeks = useMemo(() => toWeeks(data.days), [data]);
  const root = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const sheen = useRef<HTMLSpanElement>(null);
  const rim = useRef<HTMLSpanElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [cols, setCols] = useState(weeks.length);
  const [shown, setShown] = useState(false);

  useSpecular(pane, sheen, rim, reduce);

  // As many recent weeks as fit at a legible cell size.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const fit = Math.floor((e.contentRect.width + GAP) / (CELL_MIN + GAP));
      setCols(Math.max(8, Math.min(weeks.length, fit)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [weeks.length]);

  // The glass materializes (blur and scale together) once, as it scrolls in.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setShown(true);
        io.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const visible = useMemo(() => weeks.slice(-cols), [weeks, cols]);
  const full = cols === weeks.length;
  const count = full ? data.total : visible.flat().reduce((s, d) => s + (d?.count ?? 0), 0);
  const span = full ? 'in the last year' : `in the last ${cols} weeks`;
  const toolCount = lanes.reduce((n, l) => n + l.tools.length, 0);

  // The readout under the grid is written directly: hovering a day is a text swap, not a render.
  const idle = `${live ? 'Live from GitHub' : 'Snapshot'} · ${fmt.format(new Date(data.fetchedAt))}`;
  const idleRef = useRef(idle);
  useEffect(() => {
    idleRef.current = idle;
    if (readout.current) readout.current.textContent = idle;
  }, [idle]);
  const onGridOver = (e: React.PointerEvent) => {
    const t = e.target as HTMLElement;
    const d = t.dataset.c != null ? visible[+t.dataset.c]?.[+t.dataset.r!] : null;
    if (d && readout.current) readout.current.textContent = describe(d);
  };
  const onGridLeave = () => {
    if (readout.current) readout.current.textContent = idleRef.current;
  };

  return (
    <div ref={root} className="sc" data-in={shown || undefined}>
      <span className="sc-backdrop" aria-hidden>
        <i />
        <i />
        <i />
      </span>
      <div ref={pane} className="sc-pane" data-lg="card">
        <span className="sc-sheen" aria-hidden>
          <i ref={sheen} />
        </span>
        <span className="sc-rim" aria-hidden>
          <i ref={rim} />
        </span>

        {/* ── commit log ─────────────────────────────── */}
        <div className="sc-log">
          <div className="sc-log-head">
            <div className="sc-who">
              <span className="label">Commit log</span>
              <a className="sc-handle" href={gh.href} target="_blank" rel="noreferrer" data-cursor="link">
                {gh.handle}
                <ArrowUpRight aria-hidden />
              </a>
            </div>
            <p className="sc-total">
              <span className="sc-num">{count.toLocaleString('en')}</span>
              <span className="sc-num-cap">
                <span className="serif">contributions</span>
                <span className="label">{span}</span>
              </span>
            </p>
          </div>

          <div
            ref={gridRef}
            className="sc-grid"
            style={{ ['--cols' as string]: cols, ['--gap' as string]: `${GAP}px` }}
            role="img"
            aria-label={`GitHub contribution calendar: ${count} contributions ${span}.`}
            onPointerOver={onGridOver}
            onPointerLeave={onGridLeave}
          >
            <Cells weeks={visible} />
          </div>

          <div className="sc-log-foot" aria-hidden>
            <span ref={readout} className="sc-readout">
              {idle}
            </span>
            <span className="sc-legend">
              Less
              {[0, 1, 2, 3, 4].map((l) => (
                <i key={l} className="sc-cell" data-level={l} />
              ))}
              More
            </span>
          </div>
        </div>

        {/* ── stack, by use ──────────────────────────── */}
        <div className="sc-lanes">
          <div className="sc-lanes-bar">
            <span className="label">Stack, sorted by use</span>
            <span className="label sc-muted">
              {lanes.length} uses · {toolCount} tools · <span className="sc-hint-fine">drag</span>
              <span className="sc-hint-touch">swipe</span> to scrub
            </span>
          </div>

          {lanes.map((l, i) => (
            /* lane focus is pure CSS (:hover), so hovering a lane never re-renders the console */
            <div key={l.id} className="sc-lane">
              <div className="sc-lane-meta">
                <span className="sc-lane-n">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="sc-lane-title">{l.label}</h3>
                  <p className="sc-lane-use">{l.use}</p>
                  <p className="sr-only">{l.tools.join(', ')}</p>
                </div>
              </div>
              {/* alternate directions; slightly different speeds so the lanes never march in step */}
              <Tube tools={l.tools} cruise={(i % 2 ? 1 : -1) * (30 + i * 3)} />
            </div>
          ))}

          <p className="sc-practice">
            <span className="label">Also practising</span>
            <span className="sc-practice-list">{practices.join(' · ')}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
