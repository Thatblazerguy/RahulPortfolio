import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Check, Copy, Lock } from 'lucide-react';
import { recruiter } from '../data/recruiter';
import { profile } from '../data/profile';
import { socials } from '../data/social';
import { cgpa, school, university } from '../data/academics';
import { certifications } from '../data/certifications';
import { getProject } from '../data/projects';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import './recruiter.css';

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="rc-section" aria-labelledby={`rc-${id}`}>
      <h2 id={`rc-${id}`} className="rc-h">
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Recruiter mode: one fast, plain page with the wins first. No 3D scene and no
 * scroll choreography; prints to a clean summary.
 */
export default function Recruiter() {
  useDocumentMeta({
    title: 'Recruiter summary',
    description: `${profile.name}: ${recruiter.headline} Wins, experience, projects and education on one page.`,
    path: '/recruiter',
  });
  const [copied, setCopied] = useState(false);
  const linkedin = socials.find((s) => s.id === 'linkedin')!;
  const github = socials.find((s) => s.id === 'github')!;

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <main id="main" className="rc">
      <div className="shell rc-shell">
        <header className="rc-head">
          <p className="label rc-mode">
            <span className="rc-mode-dot" aria-hidden /> Recruiter summary · updated {recruiter.updated}
          </p>
          <h1 className="rc-name">{profile.name}</h1>
          <p className="rc-headline">{recruiter.headline}</p>
          <p className="rc-meta">
            <span>
              {recruiter.experience.roles[0].title}, {recruiter.experience.org}
            </span>
            <span>
              {university.name}, {university.years.replace(/\s*—\s*/, '–')}
            </span>
            <span>{profile.location}</span>
          </p>
          {recruiter.openTo && (
            <p className="rc-open">
              <b>Open to:</b> {recruiter.openTo}
            </p>
          )}

          <div className="rc-actions">
            <a href={profile.resumeUrl} download className="btn btn-dark" data-cursor="link">
              Download résumé <ArrowDown className="arrow-d" aria-hidden />
            </a>
            <button type="button" className="btn btn-outline" onClick={copyEmail} data-cursor="link" aria-live="polite">
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
              {copied ? 'Email copied' : profile.email}
            </button>
            <a href={linkedin.href} target="_blank" rel="noreferrer" className="btn btn-outline" data-cursor="link">
              LinkedIn <ArrowUpRight aria-hidden />
            </a>
            <a href={github.href} target="_blank" rel="noreferrer" className="btn btn-outline" data-cursor="link">
              GitHub <ArrowUpRight aria-hidden />
            </a>
          </div>
          {/* only in print: the buttons above are hidden there */}
          <p className="rc-print-contact">
            {profile.email} · linkedin.com/in/{linkedin.handle} · github.com/{github.handle.replace('@', '')}
          </p>
        </header>

        <Section id="wins" title="Wins">
          <ul className="rc-wins">
            {recruiter.wins.map((w) => (
              <li key={w.label} className="rc-win">
                <b className="rc-win-value">{w.value}</b>
                <span className="rc-win-label">{w.label}</span>
                <span className="rc-win-detail">{w.detail}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="experience" title="Experience">
          <p className="rc-org">
            <b>{recruiter.experience.org}</b> <span className="muted">· {recruiter.experience.place}</span>
          </p>
          <ol className="rc-roles">
            {recruiter.experience.roles.map((r) => (
              <li key={r.title} className="rc-role">
                <div className="rc-role-head">
                  <h3>{r.title}</h3>
                  <span className="label">
                    {r.period}
                    {'current' in r && r.current && <span className="rc-now">Current</span>}
                  </span>
                </div>
                <ul>
                  {r.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="projects" title="Projects">
          <ul className="rc-projects">
            {recruiter.projects.map((pp) => {
              const p = getProject(pp.slug);
              if (!p) return null;
              return (
                <li key={pp.slug} className="rc-project">
                  <div className="rc-project-head">
                    <h3>{p.name}</h3>
                    <span className="label">{p.year}</span>
                  </div>
                  <p className="rc-pitch">{pp.pitch}</p>
                  <p className="rc-proof">{pp.proof}</p>
                  <p className="rc-links">
                    {p.links.live && (
                      <a href={p.links.live} target="_blank" rel="noreferrer" className="ulink" data-cursor="link">
                        Live demo <ArrowUpRight size={14} aria-hidden />
                      </a>
                    )}
                    {p.links.github && (
                      <a href={p.links.github} target="_blank" rel="noreferrer" className="ulink" data-cursor="link">
                        Code <ArrowUpRight size={14} aria-hidden />
                      </a>
                    )}
                    {p.links.privateNote && (
                      <span className="rc-private">
                        <Lock size={13} aria-hidden /> Private repo, walkthrough on request
                      </span>
                    )}
                    <Link to={`/work/${p.slug}`} className="ulink" data-cursor="link">
                      Case study
                    </Link>
                  </p>
                </li>
              );
            })}
          </ul>
        </Section>

        <div className="rc-cols">
          <Section id="education" title="Education">
            <ul className="rc-list">
              <li>
                <b>{university.name}</b>
                <span>
                  {university.course} · {university.years.replace(/\s*—\s*/, '–')}
                </span>
                <span>
                  CGPA {cgpa.value} / {cgpa.scale}
                </span>
              </li>
              <li>
                <b>{school.name}, Dubai</b>
                <span>CBSE · {school.years.replace(/\s*—\s*/, '–')}</span>
                <span>{[...school.results].reverse().map((r) => `${r.label} ${r.value}${r.unit}`).join(' · ')}</span>
              </li>
            </ul>
          </Section>

          <Section id="skills" title="Skills">
            <dl className="rc-skills">
              {recruiter.skills.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.items}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="leadership" title="Leadership">
            <ul className="rc-bullets">
              {recruiter.leadership.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </Section>

          <Section id="certs" title="Certifications">
            <ul className="rc-bullets">
              {certifications.map((c) => (
                <li key={c.id}>
                  {c.issuer}:{' '}
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noreferrer" className="ulink" data-cursor="link">
                      {c.title}
                    </a>
                  ) : (
                    c.title
                  )}
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <p className="rc-foot label no-print">
          Want the full story? <Link to="/" className="ulink">See the portfolio</Link> or <Link to="/about" className="ulink">read about me</Link>.
        </p>
      </div>
    </main>
  );
}
