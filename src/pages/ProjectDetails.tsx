import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Lock } from 'lucide-react';
import { allProjects as projects, getProject, type Block, type Project } from '../data/projects';
import { profile } from '../data/profile';
import { PersonalSceneLayer } from '../components/hero/PersonalSceneLayer';
import { RevealLines, Reveal } from '../components/interactions/Reveal';
import { Github } from '../components/interactions/BrandIcons';
import { Gallery } from '../components/case-studies/Gallery';
import { ArchitectureStack, BarChart, DataTable, IATree } from '../components/case-studies/Diagrams';
import { ScribeArtwork } from '../components/projects/Artworks';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import { sceneStore } from '../lib/sceneStore';
import NotFound from './NotFound';
import { defaultConfig, type InstallationConfig } from '../scenes/personal/config';
import '../components/case-studies/case-study.css';

/** Per-project glass for the case-study hero: fewer fins, its own refraction character. */
const SCENE_CONFIG: Record<Project['theme'], Partial<InstallationConfig>> = {
  f1: { panels: { ...defaultConfig.panels, count: 8, refraction: 1.2, magnification: [0.55, 1.7] } },
  scribe: { panels: { ...defaultConfig.panels, count: 7, refraction: 0.9, frost: [0.06, 0.18], width: [0.6, 1] } },
  cricket: { panels: { ...defaultConfig.panels, count: 9, refraction: 1, width: [0.4, 0.75] } },
  tripwise: { panels: { ...defaultConfig.panels, count: 8, refraction: 1.1, width: [0.45, 0.85] } },
  venture: { panels: { ...defaultConfig.panels, count: 7, refraction: 1.05, width: [0.55, 0.95] } },
};

const SECTIONS = [
  ['overview', 'Overview'],
  ['problem', 'Problem'],
  ['thinking', 'Product thinking'],
  ['research', 'Research'],
  ['structure', 'Information architecture'],
  ['design', 'Design approach'],
  ['interface', 'Interface'],
  ['interaction', 'Interaction'],
  ['architecture', 'Architecture'],
  ['challenges', 'Challenges'],
  ['learnings', 'Learnings'],
  ['links', 'Links'],
] as const;

function Blocks({ items, numbered = false }: { items: Block[]; numbered?: boolean }) {
  return (
    <div className="cs-blocks">
      {items.map((b, i) => (
        <Reveal key={b.title} className="cs-block" delay={i * 0.06}>
          <span className="cs-block-n mono">{numbered ? String(i + 1).padStart(2, '0') : '—'}</span>
          <h4 className="cs-block-title">{b.title}</h4>
          <p className="pretty">{b.body}</p>
        </Reveal>
      ))}
    </div>
  );
}

function Section({ id, n, title, children, wide = false }: { id: string; n: string; title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <section id={id} className={`cs-section${wide ? ' cs-section--wide' : ''}`} aria-labelledby={`${id}-h`}>
      <header className="cs-section-head">
        <span className="mono cs-section-n">{n}</span>
        <h2 id={`${id}-h`} className="cs-section-title">
          {title}
        </h2>
      </header>
      <div className="cs-section-body">{children}</div>
    </section>
  );
}

function useActiveId(ids: readonly string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-40% 0px -55% 0px' });
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [ids]);
  return active;
}

export default function ProjectDetails() {
  const { slug } = useParams();
  const p = getProject(slug);
  const cs = p?.caseStudy;

  useDocumentMeta({ title: p ? `${p.name} — Case study` : 'Not found', description: p?.summary, path: `/work/${slug}` });

  const visible = useMemo(
    () => SECTIONS.filter(([id]) => id !== 'research' || !!cs?.research).map(([id]) => id),
    [cs],
  );
  const active = useActiveId(visible);

  useEffect(() => {
    if (p) sceneStore.accent = p.accent;
  }, [p]);

  if (!p || !cs) return <NotFound />;

  const idx = projects.findIndex((x) => x.slug === p.slug);
  const next = projects[(idx + 1) % projects.length];
  const prev = projects[(idx - 1 + projects.length) % projects.length];
  let n = 0;
  const num = () => String(++n).padStart(2, '0');

  return (
    <main id="main" className="cs" data-theme={p.theme} style={{ ['--accent' as string]: p.accent }}>
      {/* 1 · Introduction */}
      <header className="cs-hero">
        <PersonalSceneLayer variant="contained" poster={false} subject="sculpture" accent={p.accent} config={SCENE_CONFIG[p.theme]} />
        <div className="cs-hero-inner shell">
          <Link to="/#projects" className="cs-back label" data-cursor="link">
            <ArrowLeft size={14} aria-hidden /> All projects
          </Link>
          <div className="cs-hero-meta">
            <span className="label">
              <span className="cs-idx chapter-n">{p.index}</span> / Case study
            </span>
            <span className="label">{p.category}</span>
          </div>
          <RevealLines as="h1" immediate delay={0.15} className="cs-title" lines={[p.name]} />
          <Reveal immediate delay={0.4}>
            <p className="cs-tagline serif">{p.tagline}</p>
          </Reveal>
          <Reveal immediate delay={0.55} className="cs-hero-foot">
            <dl className="cs-meta">
              <div>
                <dt className="label">Year</dt>
                <dd>{p.year}</dd>
              </div>
              <div>
                <dt className="label">Role</dt>
                <dd>{p.role}</dd>
              </div>
              <div>
                <dt className="label">Stack</dt>
                <dd>{p.stack.join(', ')}</dd>
              </div>
            </dl>
            <div className="cs-hero-actions">
              {p.links.live && (
                <a href={p.links.live} target="_blank" rel="noreferrer" className="btn btn-primary" data-cursor="link">
                  Live demo <ArrowUpRight aria-hidden />
                </a>
              )}
              {p.links.github && (
                <a href={p.links.github} target="_blank" rel="noreferrer" className="btn btn-ghost" data-cursor="link">
                  <Github aria-hidden /> Source
                </a>
              )}
              {p.links.privateNote && (
                <span className="cs-private label">
                  <Lock size={12} aria-hidden /> {p.links.privateNote}
                </span>
              )}
            </div>
          </Reveal>
        </div>
      </header>

      {/* 2 · Hero interface preview */}
      <div className="shell cs-preview-wrap">
        <Reveal className="cs-preview" y={60}>
          {p.hero ? (
            <figure className="frame cs-preview-frame">
              <img src={p.hero.src} alt={p.hero.alt} width={1600} height={1000} fetchPriority="high" />
            </figure>
          ) : (
            <ScribeArtwork large />
          )}
        </Reveal>
        <dl className="cs-facts">
          {p.facts.map((f, i) => (
            <Reveal key={f.label} delay={i * 0.06} className="cs-fact">
              <dt className="label">{f.label}</dt>
              <dd>{f.value}</dd>
            </Reveal>
          ))}
        </dl>
        <p className="cs-facts-note label">Figures quoted from the project&rsquo;s own README.</p>
      </div>

      <div className="shell cs-layout">
        <nav className="cs-toc" aria-label="Case study sections">
          <span className="label">Contents</span>
          <ol>
            {SECTIONS.filter(([id]) => visible.includes(id)).map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} aria-current={active === id ? 'true' : undefined} data-cursor="link">
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="cs-content">
          <Section id="overview" n={num()} title="Overview">
            <p className="cs-lead pretty">{cs.intro}</p>
          </Section>

          {/* 3 · Problem + 4 · Objectives */}
          <Section id="problem" n={num()} title="Problem & objectives">
            <div className="cs-split">
              <Reveal>
                <p className="cs-problem pretty">{cs.problem}</p>
              </Reveal>
              <Reveal delay={0.1}>
                <span className="label">Objectives</span>
                <ol className="cs-objectives">
                  {cs.objectives.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ol>
              </Reveal>
            </div>
          </Section>

          {/* 5 · Product thinking */}
          <Section id="thinking" n={num()} title="Product thinking">
            <Blocks items={cs.productThinking} />
          </Section>

          {/* 6 · Research & exploration */}
          {cs.research && (
            <Section id="research" n={num()} title="Research & evaluation">
              <p className="cs-body pretty">{cs.research.intro}</p>
              <div className="cs-research">
                {cs.research.chart && <BarChart chart={cs.research.chart} />}
                {cs.research.table && <DataTable {...cs.research.table} />}
              </div>
            </Section>
          )}

          {/* 7 · Information architecture */}
          <Section id="structure" n={num()} title="Information architecture">
            <IATree ia={cs.ia} />
          </Section>

          {/* 8 · Design approach */}
          <Section id="design" n={num()} title="Design approach">
            <Blocks items={cs.designApproach} numbered />
          </Section>

          {/* 9 · Interface details */}
          <Section id="interface" n={num()} title="Interface details" wide>
            {cs.interfaceDetails.length ? (
              <Gallery images={cs.interfaceDetails} />
            ) : (
              <div className="cs-placeholder">
                <p className="pretty">
                  {p.links.privateNote
                    ? 'This project lives in a private repository, so no interface screenshots are published here. The illustration above shows its documented structure.'
                    : 'Interface screenshots for this project have not been published yet. The illustration above follows its documented design system.'}
                </p>
                <span className="label">Screenshots — to be added</span>
              </div>
            )}
          </Section>

          {/* 10 · Interaction design */}
          <Section id="interaction" n={num()} title="Interaction design">
            <Blocks items={cs.interaction} />
          </Section>

          {/* 11 · Technical architecture */}
          <Section id="architecture" n={num()} title="Technical architecture">
            <ArchitectureStack layers={cs.architecture.layers} caption={cs.architecture.caption} />
          </Section>

          {/* 12 · Challenges */}
          <Section id="challenges" n={num()} title="Challenges">
            <Blocks items={cs.challenges} numbered />
          </Section>

          {/* 13 · Learnings */}
          <Section id="learnings" n={num()} title="Learnings">
            <ul className="cs-learnings">
              {cs.learnings.map((l, i) => (
                <Reveal as="li" key={l} delay={i * 0.06}>
                  {l}
                </Reveal>
              ))}
            </ul>
          </Section>

          {/* 14 · Links */}
          <Section id="links" n={num()} title="Project links">
            <div className="cs-links">
              {p.links.live && (
                <a href={p.links.live} target="_blank" rel="noreferrer" className="cs-link" data-cursor="link">
                  <span className="label">Live demo</span>
                  <span>{p.links.live.replace('https://', '')}</span>
                  <ArrowUpRight aria-hidden />
                </a>
              )}
              {p.links.github && (
                <a href={p.links.github} target="_blank" rel="noreferrer" className="cs-link" data-cursor="link">
                  <span className="label">Repository</span>
                  <span>{p.links.github.replace('https://', '')}</span>
                  <ArrowUpRight aria-hidden />
                </a>
              )}
              {p.links.privateNote && (
                <a href={`mailto:${profile.email}?subject=${encodeURIComponent(`${p.name} walkthrough`)}`} className="cs-link" data-cursor="link">
                  <span className="label">Walkthrough</span>
                  <span>Ask for a private demo</span>
                  <ArrowUpRight aria-hidden />
                </a>
              )}
            </div>
          </Section>
        </div>
      </div>

      <nav className="cs-next shell" aria-label="More case studies">
        <Link to={`/work/${prev.slug}`} className="cs-next-link cs-next-link--prev" data-cursor="link">
          <span className="label">
            <ArrowLeft size={13} aria-hidden /> Previous
          </span>
          <span className="cs-next-name">{prev.name}</span>
        </Link>
        <Link to={`/work/${next.slug}`} className="cs-next-link" data-cursor="view" data-cursor-label="Next">
          <span className="label">
            Next case study <ArrowRight size={13} aria-hidden />
          </span>
          <span className="cs-next-name">{next.name}</span>
        </Link>
      </nav>
    </main>
  );
}
