import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import { Github } from '../interactions/BrandIcons';
import { Reveal, RevealLines } from '../interactions/Reveal';
import { allProjects, type Project } from '../../data/projects';
import type { ObjectKind } from '../../scenes/mobile/ProjectObject';
import { ObjectSlot } from './ObjectSlot';
import './projects-mobile.css';

/** The three flagships each get one small 3D object; the other two lead with their screenshot. */
const OBJECTS: Partial<Record<string, { kind: ObjectKind; label: string }>> = {
  'meeting-scribe': { kind: 'mic', label: 'A studio microphone over a softly moving waveform' },
  'f1-principal': { kind: 'car', label: 'A silver Formula 1 car, turning slowly' },
  'cricket-intelligence': { kind: 'ball', label: 'A floating cricket ball' },
};

/** 800px copies of the covers (public/images/mobile), for phone-width screens. */
const phoneCover = (p: Project) => `/images/mobile/${p.slug}.webp`;

function Links({ p }: { p: Project }) {
  return (
    <div className="mp-links">
      <Link to={`/work/${p.slug}`} className="btn btn-dark">
        View project <ArrowRight className="arrow-r" aria-hidden />
      </Link>
      {p.links.github && (
        <a href={p.links.github} target="_blank" rel="noreferrer" className="btn btn-outline" aria-label={`${p.name} on GitHub (opens in a new tab)`}>
          <Github aria-hidden /> GitHub
        </a>
      )}
      {p.links.live && (
        <a href={p.links.live} target="_blank" rel="noreferrer" className="mp-textlink">
          Live demo <ArrowUpRight aria-hidden />
        </a>
      )}
      {p.links.privateNote && (
        <span className="mp-private">
          <Lock aria-hidden /> Private repository · walkthrough on request
        </span>
      )}
    </div>
  );
}

function Shot({ p }: { p: Project }) {
  return (
    <figure className="mp-shot">
      <img
        src={phoneCover(p)}
        srcSet={`${phoneCover(p)} 800w, ${p.exhibit.cover.src} 1600w`}
        sizes="(max-width: 719px) calc(100vw - 40px), 680px"
        width={1600}
        height={1000}
        alt={p.exhibit.cover.alt}
        loading="lazy"
        decoding="async"
      />
    </figure>
  );
}

function Meta({ p }: { p: Project }) {
  return (
    <p className="mp-meta label">
      <span className="chapter-n">{p.index}</span> / 0{allProjects.length} · {p.exhibit.category}
    </p>
  );
}

/** Flagship: number → title → description → object → screenshot → features → links. */
function Flagship({ p }: { p: Project }) {
  const object = OBJECTS[p.slug];
  return (
    <article className="mp-item" aria-labelledby={`mp-${p.slug}`}>
      <Reveal y={16}>
        <Meta p={p} />
        <h3 id={`mp-${p.slug}`} className="mp-title">
          {p.name}
        </h3>
        <p className="mp-desc pretty">{p.exhibit.description}</p>
      </Reveal>
      {object && <ObjectSlot kind={object.kind} label={object.label} />}
      <Reveal y={16}>
        <Shot p={p} />
      </Reveal>
      <Reveal y={12} className="mp-detail">
        <ul className="mp-facts" aria-label="Key features">
          {p.exhibit.keyFacts.slice(0, 4).map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        {p.exhibit.stat && (
          <p className="mp-stat">
            <span className="mp-stat-v">{p.exhibit.stat.value}</span>
            <span className="label">{p.exhibit.stat.label}</span>
          </p>
        )}
        <Links p={p} />
      </Reveal>
    </article>
  );
}

/** Supporting builds: number → title → short description → large screenshot → links. */
function Build({ p }: { p: Project }) {
  return (
    <article className="mp-item mp-item--build" aria-labelledby={`mp-${p.slug}`}>
      <Reveal y={16}>
        <Meta p={p} />
        <h3 id={`mp-${p.slug}`} className="mp-title">
          {p.name}
        </h3>
        <p className="mp-desc pretty">{p.exhibit.description}</p>
      </Reveal>
      <Reveal y={16}>
        <Shot p={p} />
        <Links p={p} />
      </Reveal>
    </article>
  );
}

/**
 * Chapter 03 on phones. A plain vertical read, one project at a time, no pinning:
 * the desktop wheel (ProjectExhibition) does not mount here at all.
 */
export function ProjectsMobile() {
  const flagships = allProjects.filter((p) => OBJECTS[p.slug]);
  const builds = allProjects.filter((p) => !OBJECTS[p.slug]);
  return (
    <section id="projects" className="mp" data-stage="5" data-stage-span="4" aria-labelledby="mp-heading">
      <div className="shell">
        <header className="mp-head">
          <p className="label">
            <span className="chapter-n">03</span> / Signature projects
          </p>
          <RevealLines
            as="h2"
            className="h2 mp-heading"
            lines={[
              <span key="a" id="mp-heading">
                Selected
              </span>,
              <span key="b" className="serif">
                work.
              </span>,
            ]}
          />
        </header>

        {flagships.map((p) => (
          <Flagship key={p.slug} p={p} />
        ))}

        <p className="mp-sub label">Also built</p>
        {builds.map((p) => (
          <Build key={p.slug} p={p} />
        ))}
      </div>
    </section>
  );
}
