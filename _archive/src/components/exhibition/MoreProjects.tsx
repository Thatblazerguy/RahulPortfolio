import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Github } from '../interactions/BrandIcons';
import { Magnetic } from '../interactions/Magnetic';
import { Reveal, RevealLines } from '../interactions/Reveal';
import { allProjects, moreProjects, type Img, type Project } from '../../data/projects';
import './more.css';

function Copy({ p }: { p: Project }) {
  return (
    <div className="mp-copy">
      <Reveal>
        <p className="label mp-meta">
          <span className="mp-idx">{p.index}</span> / 0{allProjects.length} · {p.exhibit.category}
        </p>
        <h3 className="mp-name">{p.name}</h3>
        <p className="mp-desc pretty">{p.exhibit.description}</p>
      </Reveal>
      <Reveal delay={0.08}>
        <ul className="mp-facts" aria-label="Key features">
          {p.exhibit.keyFacts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </Reveal>
      <Reveal delay={0.14}>
        <ul className="mp-tech" aria-label="Technology">
          {p.exhibit.tech.map((t) => (
            <li key={t} className="chip">
              {t}
            </li>
          ))}
        </ul>
        <div className="mp-links">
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
        </div>
      </Reveal>
    </div>
  );
}

/** Browser-style frame around a real screenshot. */
function Frame({ img, url, className, eager }: { img: Img; url: string; className?: string; eager?: boolean }) {
  return (
    <figure className={`mp-frame ${className ?? ''}`}>
      <div className="mp-frame-bar" aria-hidden>
        <i />
        <i />
        <i />
        <span>{url}</span>
      </div>
      <div className="mp-frame-img">
        <img src={img.src} alt={img.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" width={1600} height={1000} />
      </div>
    </figure>
  );
}

/** TripWise: a large screenshot with two smaller screens drifting at different parallax depths. */
function TripVisual({ p }: { p: Project }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const yMain = useTransform(scrollYProgress, (v) => (reduce ? 0 : (0.5 - v) * 50));
  const yBack = useTransform(scrollYProgress, (v) => (reduce ? 0 : (0.5 - v) * -60));
  const yFront = useTransform(scrollYProgress, (v) => (reduce ? 0 : (0.5 - v) * 120));
  const [main, back, front] = p.previews;
  return (
    <div ref={ref} className="mp-visual mp-visual--trip">
      <motion.div className="mp-layer mp-layer--back" style={{ y: yBack }}>
        <Frame img={back} url="tripwise / itinerary" />
      </motion.div>
      <motion.div className="mp-layer mp-layer--main" style={{ y: yMain }}>
        <Frame img={main} url="tripwise / where should you go?" eager />
      </motion.div>
      <motion.div className="mp-layer mp-layer--front" style={{ y: yFront }}>
        <Frame img={front} url="tripwise / budget" />
      </motion.div>
    </div>
  );
}

/**
 * VentureScope: an analytics console. Real figures from the README as metric
 * tiles over a measured grid, the main screen, and a filmstrip of real screens
 * that swaps the main view on hover or focus.
 */
function VentureVisual({ p }: { p: Project }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, (v) => (reduce ? 0 : (0.5 - v) * 40));
  const screens = p.caseStudy.interfaceDetails.filter((d) => /dashboard|weekly-digest|investor-intel|copilot/.test(d.src));
  const [i, setI] = useState(0);
  const cur = screens[i] ?? p.previews[0];
  return (
    <div ref={ref} className="mp-visual mp-visual--venture">
      <div className="mp-console glass">
        <div className="mp-console-head">
          <span className="label">Gap radar · signals</span>
          <span className="label mp-live">
            <i aria-hidden /> Pipeline
          </span>
        </div>
        <dl className="mp-metrics">
          {p.facts.map((f) => (
            <div key={f.label} className="mp-metric">
              <dd>{f.value}</dd>
              <dt className="label">{f.label}</dt>
            </div>
          ))}
        </dl>
        <motion.div className="mp-console-main" style={{ y }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img
              key={cur.src}
              src={cur.src}
              alt={cur.alt}
              loading="lazy"
              decoding="async"
              width={1600}
              height={1000}
              initial={{ opacity: 0, scale: 1.015 }}
              animate={{ opacity: 1, scale: 1, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            />
          </AnimatePresence>
        </motion.div>
        <p className="mp-caption">{cur.caption}</p>
        <ul className="mp-strip" aria-label="VentureScope screens">
          {screens.map((s, k) => (
            <li key={s.src}>
              <button
                type="button"
                className="mp-thumb"
                aria-pressed={k === i}
                aria-label={s.alt}
                onMouseEnter={() => setI(k)}
                onFocus={() => setI(k)}
                onClick={() => setI(k)}
                data-cursor="link"
              >
                <img src={s.src} alt="" loading="lazy" decoding="async" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Projects 04 and 05: compact but prominent, after the 3D exhibition. No 3D, no extra chapter. */
export function MoreProjects() {
  const [trip, venture] = moreProjects;
  return (
    <section id="more-projects" className="mp" aria-labelledby="more-title">
      <div className="shell">
        <header className="mp-head">
          <p className="label">
            <span className="mp-idx">02</span> / Signature projects · continued
          </p>
          <RevealLines
            as="h2"
            className="h2 mp-title"
            lines={[
              <span key="a" id="more-title">
                Two more
              </span>,
              <span key="b" className="serif">
                builds.
              </span>,
            ]}
          />
        </header>

        <article className="mp-row" aria-label={trip.name}>
          <TripVisual p={trip} />
          <Copy p={trip} />
        </article>

        <article className="mp-row mp-row--reverse" aria-label={venture.name}>
          <Copy p={venture} />
          <VentureVisual p={venture} />
        </article>
      </div>
    </section>
  );
}
