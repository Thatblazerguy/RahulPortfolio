import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { RevealLines, Reveal } from '../interactions/Reveal';
import { cgpa, journeyHeadline, places, routeDistance, school, university } from '../../data/academics';
import { GeoGlobe, type GeoGlobeHandle, type GlobeConnection, type GlobeLocation } from '@/components/ui/geo-globe';
import './journey.css';

type GlobeStage = 'uae' | 'move' | 'blr';

/** Dubai's label sits left of its dot, clear of the arc that leaves eastward; Bengaluru's sits right. */
const GLOBE_PLACES: GlobeLocation[] = [
  { id: 'dubai', label: `${places.dubai.label}, ${places.dubai.country}`, lat: places.dubai.lat, lon: places.dubai.lon, labelSide: 'left' },
  { id: 'bengaluru', label: `${places.bengaluru.label}, ${places.bengaluru.country}`, lat: places.bengaluru.lat, lon: places.bengaluru.lon, labelSide: 'right' },
];
/** Only the flights pushed below; no demo traffic. */
const NO_CONNECTIONS: GlobeConnection[] = [];
/**
 * Close-up views of the Gulf and India, one per stage. The zooms (the globe's radius is 0.38 × frame × zoom) are far
 * past the frame, so only this region is on screen; the frame's edge fades out in a circle (journey.css).
 * - uae / blr: centred between the two cities but leaning toward the stage's city, so both stay in view.
 * - move: a little south of the route, because a lift straight toward the viewer is invisible; with the route in
 *   the upper half of the view the arc bows up on screen.
 */
const VIEWS: Record<GlobeStage, { lat: number; lon: number; zoom: number }> = {
  uae: { lat: 21, lon: 61, zoom: 2.4 },
  move: { lat: 12, lon: 66.4, zoom: 2.1 },
  blr: { lat: 15.5, lon: 72.5, zoom: 2.4 },
};
/**
 * Phones: the card covers the lower part of the globe, so the view moves south (degrees) and the cities ride
 * higher. Stage 03's card is the tallest.
 */
const PHONE_LIFT: Record<GlobeStage, number> = { uae: 7, move: 7, blr: 13 };
/** While stage 02 is on screen the flight repeats, so the route is always mid-air or just landed. */
const REFLY_MS = 3200;

const CAPTIONS: Record<GlobeStage, string> = {
  uae: `${places.dubai.label}, ${places.dubai.country} · ${places.dubai.coords}`,
  move: `${places.dubai.label} → ${places.bengaluru.label} · ${routeDistance}`,
  blr: `${places.bengaluru.label}, ${places.bengaluru.country} · ${places.bengaluru.coords}`,
};

/**
 * The dotted globe pinned beside the three stages: it zooms in on the UAE, flies the Dubai → Bengaluru arc during
 * the move, then settles over Bengaluru. Drag to turn it; the markers are buttons.
 */
function JourneyGlobe({ stage }: { stage: GlobeStage | null }) {
  const globe = useRef<GeoGlobeHandle>(null);
  const flights = useRef(0);

  useEffect(() => {
    const g = globe.current;
    if (!g || !stage) return;
    const lift = window.matchMedia('(max-width: 719px)').matches ? PHONE_LIFT[stage] : 0;
    const view = VIEWS[stage];
    g.flyTo({ lat: view.lat - lift, lon: view.lon }, view.zoom);
    if (stage !== 'move') return;
    const fly = () => g.push({ id: `move-${flights.current++}`, from: 'dubai', to: 'bengaluru' });
    // let the turn toward the route land before the first take-off
    const first = window.setTimeout(fly, 450);
    const again = window.setInterval(() => !document.hidden && fly(), REFLY_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(again);
    };
  }, [stage]);

  return (
    <div className="jr-globe">
      <GeoGlobe
        ref={globe}
        locations={GLOBE_PLACES}
        connections={NO_CONNECTIONS}
        defaultCenter={{ lat: VIEWS.uae.lat, lon: VIEWS.uae.lon }}
        density="regular"
        label="Rahul's move from Dubai, UAE to Bengaluru, India"
        shape="square"
        labels="always"
        className="max-w-none"
      />
      <p className="jr-globe-cap label" aria-hidden>
        <span key={stage ?? 'none'}>{stage ? CAPTIONS[stage] : CAPTIONS.uae}</span>
      </p>
    </div>
  );
}

/** Which stage section crosses the middle of the viewport. */
function useGlobeStage(root: React.RefObject<HTMLDivElement | null>) {
  const [stage, setStage] = useState<GlobeStage | null>(null);
  useEffect(() => {
    const sections = root.current?.querySelectorAll<HTMLElement>('[data-globe-stage]');
    if (!sections?.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setStage(entry.target.getAttribute('data-globe-stage') as GlobeStage);
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [root]);
  return stage;
}

function StageTag({ n, title }: { n: string; title: string }) {
  return (
    <p className="jr-tag label">
      <span className="jr-tag-n">Stage {n}</span>
      <span>{title}</span>
    </p>
  );
}

/** Small HTML route (also the no-WebGL story): a marker travels DXB → BLR with scroll. */
function RouteStrip() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 90%', 'start 25%'] });
  // Transforms, not width/left: the strip moves on every scroll frame and must not trigger layout.
  const fill = useTransform(scrollYProgress, (v) => Math.min(1, Math.max(0, v)));
  const x = useTransform(fill, (v) => `${v * 100}%`);
  return (
    <div ref={ref} className="jr-route" aria-hidden>
      <div className="jr-route-end">
        <span className="jr-code">DXB</span>
        <span className="label">{places.dubai.coords}</span>
      </div>
      <div className="jr-route-track">
        <motion.i className="jr-route-fill" style={{ scaleX: fill }} />
        <motion.span className="jr-route-runner" style={{ x }}>
          <b className="jr-route-dot" />
        </motion.span>
      </div>
      <div className="jr-route-end jr-route-end--r">
        <span className="jr-code">BLR</span>
        <span className="label">{places.bengaluru.coords}</span>
      </div>
    </div>
  );
}

/** A value shown against its own scale. Real numbers only; no rankings. */
function Milestone({ label, value, unit, max, accent, note }: { label: string; value: string; unit: string; max: number; accent?: boolean; note?: string }) {
  const pct = (parseFloat(value) / max) * 100;
  return (
    <div className={`jr-mile${accent ? ' jr-mile--accent' : ''}`}>
      <span className="label">{label}</span>
      <span className="jr-mile-v">
        {value}
        <small>{unit}</small>
      </span>
      <span className="jr-mile-bar" aria-hidden>
        <i style={{ width: `${pct}%` }} />
      </span>
      {note && <span className="jr-mile-note">{note}</span>}
    </div>
  );
}

/** Chapter 04. A short cinematic timeline, UAE → Bengaluru, beside a dotted globe that flies the route. */
export function Journey() {
  const stagesRef = useRef<HTMLDivElement>(null);
  const stage = useGlobeStage(stagesRef);
  return (
    <div id="journey" className="journey" aria-labelledby="journey-title">
      {/* intro: the globe arrives, facing Dubai */}
      <section className="jr jr--intro" data-stage="6">
        <div className="jr-sticky shell">
          <div className="jr-intro">
            <p className="label">
              <span className="jr-idx chapter-n">04</span> / My journey
            </p>
            <RevealLines as="h2" className="h2 jr-headline balance" lines={journeyHeadline.map((l, i) => (i === 2 ? <span key={l} className="serif">{l}</span> : <span key={l}>{l}</span>))} />
            <span id="journey-title" className="sr-only">
              My journey: {journeyHeadline.join(' ')}
            </span>
          </div>
        </div>
      </section>

      <div ref={stagesRef} className="jr-stages">
        {/* the globe stays pinned beside all three stages */}
        <div className="jr-globe-track">
          <div className="jr-globe-sticky shell">
            <JourneyGlobe stage={stage} />
          </div>
        </div>

        {/* stage 01: UAE */}
        <section className="jr jr--uae" data-globe-stage="uae" aria-label="Stage 01: UAE">
          <div className="jr-sticky shell">
            <div className="jr-card glass">
              <Reveal>
                <StageTag n="01" title="UAE" />
                <h3 className="jr-title">{school.name}</h3>
                <p className="jr-meta">
                  <span>{school.place}</span>
                  <span>{school.years}</span>
                </p>
              </Reveal>
              <Reveal delay={0.1} className="jr-results">
                {school.results.map((r) => (
                  <div key={r.label} className="jr-result">
                    <span className="jr-result-v">
                      {r.value}
                      <small>{r.unit}</small>
                    </span>
                    <span className="label">
                      {r.label} · {r.board}
                    </span>
                  </div>
                ))}
              </Reveal>
              <Reveal delay={0.18}>
                <p className="label jr-sub">Early leadership</p>
                <ul className="jr-chips">
                  {school.leadership.map((l) => (
                    <li key={l} className="chip">
                      {l}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* stage 02: the move — the route flies on the globe */}
        <section className="jr jr--move" data-stage="7" data-globe-stage="move" aria-label="Stage 02: The move">
          <div className="jr-sticky shell">
            <div className="jr-card glass">
              <Reveal>
                <StageTag n="02" title="The move" />
                <h3 className="jr-title">
                  Dubai <span className="jr-arrow">→</span> Bengaluru
                </h3>
                <p className="jr-meta">
                  <span>2024</span>
                  <span>{routeDistance}</span>
                </p>
              </Reveal>
              <Reveal delay={0.1}>
                <RouteStrip />
              </Reveal>
              <Reveal delay={0.16}>
                <p className="jr-line pretty">Ten years of school in the UAE, then a new city and a new discipline: Computer Science.</p>
              </Reveal>
            </div>
          </div>
        </section>

        {/* stage 03: Bengaluru */}
        <section className="jr jr--blr" data-stage="8" data-globe-stage="blr" aria-label="Stage 03: Bengaluru">
          <div className="jr-sticky shell">
            <div className="jr-card jr-card--wide glass">
              <Reveal>
                <StageTag n="03" title="Bengaluru" />
                <h3 className="jr-title">{university.name}</h3>
                <p className="jr-meta">
                  <span>{university.course}</span>
                  <span>{university.years}</span>
                </p>
              </Reveal>
              <Reveal delay={0.1} className="jr-milestones">
                <Milestone label={school.results[0].label} value={school.results[0].value} unit="%" max={100} />
                <Milestone label={school.results[1].label} value={school.results[1].value} unit="%" max={100} />
                <Milestone label={cgpa.label} value={cgpa.value} unit={`/ ${cgpa.scale}`} max={parseFloat(cgpa.scale)} accent note="University milestone" />
              </Reveal>
              <Reveal delay={0.18}>
                <p className="jr-line pretty">Where computer science started meeting design, engineering and product development.</p>
              </Reveal>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
