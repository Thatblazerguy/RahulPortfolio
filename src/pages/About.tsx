import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { about } from '../data/about';
import { profile } from '../data/profile';
import { socials } from '../data/social';
import { cgpa, school, university } from '../data/academics';
import { employer, leadership } from '../data/experience';
import { achievements } from '../data/achievements';
import { certifications } from '../data/certifications';
import { RevealLines, Reveal } from '../components/interactions/Reveal';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import './about.css';

/** One titled row of the page: label column on the left, content on the right. */
function Block({ id, n, title, children }: { id: string; n: string; title: string; children: ReactNode }) {
  return (
    <section className="ab-block" aria-labelledby={`${id}-h`}>
      <header className="ab-block-head">
        <span className="chapter-n ab-n">{n}</span>
        <h2 id={`${id}-h`} className="ab-block-title">
          {title}
        </h2>
      </header>
      <div className="ab-block-body">{children}</div>
    </section>
  );
}

export default function About() {
  useDocumentMeta({
    title: 'About',
    description: `About ${profile.name}: Computer Science undergraduate at ${university.name} and Product Manager at SOYL AI, based in Bengaluru.`,
    path: '/about',
  });

  const roles = [...employer.roles].reverse();
  const current = employer.roles.find((r) => r.current);

  return (
    <main id="main" className="ab">
      <section className="shell ab-hero" aria-labelledby="ab-title">
        <p className="label">
          <span className="ab-idx">About</span> / {profile.name}
        </p>
        <RevealLines
          as="h1"
          immediate
          delay={0.1}
          className="display ab-title"
          lines={[
            <span key="a" id="ab-title">
              {about.headline.first}
            </span>,
            <span key="b">
              {about.headline.second} <span className="serif">{about.headline.accent}</span>
            </span>,
          ]}
        />
      </section>

      <section className="shell ab-intro">
        <Reveal immediate delay={0.25} className="ab-portrait" as="figure">
          <div className="frame ab-photo">
            <img src={about.portrait.src} alt={about.portrait.alt} width={about.portrait.width} height={about.portrait.height} fetchPriority="high" />
          </div>
          <figcaption className="label ab-caption">
            <span className="dot" aria-hidden /> {profile.locationLong}
          </figcaption>
        </Reveal>

        <div className="ab-copy">
          <Reveal immediate delay={0.35}>
            <p className="ab-lead pretty">{about.lead}</p>
          </Reveal>
          {about.paragraphs.map((p, i) => (
            <Reveal key={p} delay={0.05 * i}>
              <p className="pretty">{p}</p>
            </Reveal>
          ))}

          <Reveal className="ab-facts">
            <dl>
              <div>
                <dt className="label">Now</dt>
                <dd>
                  {current?.title}, {employer.org}
                </dd>
              </div>
              <div>
                <dt className="label">Studying</dt>
                <dd>
                  {university.course}, {university.name}
                </dd>
              </div>
              <div>
                <dt className="label">Grew up in</dt>
                <dd>Dubai, UAE</dd>
              </div>
              <div>
                <dt className="label">Based in</dt>
                <dd>{profile.location}</dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </section>

      <div className="shell ab-blocks">
        <Block id="education" n="01" title="Education">
          <div className="ab-cards">
            <Reveal className="ab-card glass">
              <p className="label ab-card-meta">
                <span>{university.years}</span>
                <span>{university.place}</span>
              </p>
              <h3 className="ab-card-title">{university.name}</h3>
              <p className="ab-card-sub">{university.course}</p>
              <p className="ab-figure">
                <b>{cgpa.value}</b>
                <span className="muted"> / {cgpa.scale} CGPA</span>
              </p>
            </Reveal>
            <Reveal className="ab-card glass" delay={0.08}>
              <p className="label ab-card-meta">
                <span>{school.years}</span>
                <span>{school.place}</span>
              </p>
              <h3 className="ab-card-title">{school.name}</h3>
              <p className="ab-card-sub">{school.leadership.join(' · ')}</p>
              <p className="ab-figure ab-figure--pair">
                {[...school.results].reverse().map((r) => (
                  <span key={r.label}>
                    <b>
                      {r.value}
                      {r.unit}
                    </b>
                    <span className="muted">
                      {' '}
                      {r.label} ({r.board})
                    </span>
                  </span>
                ))}
              </p>
            </Reveal>
          </div>
        </Block>

        <Block id="work" n="02" title="Experience">
          <ol className="ab-roles">
            {roles.map((r, i) => (
              <Reveal as="li" key={r.title} className="ab-role" delay={i * 0.06}>
                <p className="label ab-role-dates">
                  {r.start} — {r.end}
                  {r.current && <span className="ab-now">Current</span>}
                </p>
                <div>
                  <h3 className="ab-role-title">{r.title}</h3>
                  <p className="ab-role-org">{employer.org}</p>
                  <p className="ab-role-note pretty">{r.notes[0]}</p>
                </div>
              </Reveal>
            ))}
            <Reveal as="li" className="ab-role ab-role--lead" delay={0.2}>
              <p className="label ab-role-dates">Leadership</p>
              <div>
                <h3 className="ab-role-title">
                  {leadership.club.roles.map((r) => r.title).join(' · ')}
                </h3>
                <p className="ab-role-org">{leadership.club.org}</p>
                <p className="ab-role-note pretty">{leadership.club.note}. Organises MUN conferences and public speaking events.</p>
              </div>
            </Reveal>
          </ol>
          <Link to="/#experience" className="ulink ab-more" data-cursor="link">
            See the full progression <ArrowRight size={15} aria-hidden />
          </Link>
        </Block>

        <Block id="skills" n="03" title="Skills">
          <dl className="ab-skills">
            {about.skills.map((g, i) => (
              <Reveal key={g.label} delay={i * 0.04}>
                <dt className="label">{g.label}</dt>
                <dd>
                  {g.items.map((s) => (
                    <span key={s} className="chip">
                      {s}
                    </span>
                  ))}
                </dd>
              </Reveal>
            ))}
          </dl>
        </Block>

        <Block id="recognition" n="04" title="Awards & certifications">
          <div className="ab-two">
            <ul className="ab-list">
              {achievements.map((a) => (
                <Reveal as="li" key={a.id}>
                  <span className="label">{a.kind}</span>
                  <b>{a.title}</b>
                  <span className="muted pretty">{a.detail}</span>
                </Reveal>
              ))}
            </ul>
            <ul className="ab-list">
              {certifications.map((c) => (
                <Reveal as="li" key={c.id}>
                  <span className="label">{c.issuer}</span>
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noreferrer" className="ulink" data-cursor="link">
                      <b>{c.title}</b>
                    </a>
                  ) : (
                    <b>{c.title}</b>
                  )}
                </Reveal>
              ))}
            </ul>
          </div>
        </Block>

        <Block id="interests" n="05" title="Outside work">
          <ul className="ab-interests">
            {about.interests.map((it, i) => (
              <Reveal as="li" key={it.title} className="ab-interest glass" delay={i * 0.06}>
                <h3>{it.title}</h3>
                <p className="muted pretty">{it.note}</p>
              </Reveal>
            ))}
          </ul>
        </Block>
      </div>

      <section className="shell ab-cta" aria-labelledby="ab-cta-h">
        <h2 id="ab-cta-h" className="h2 ab-cta-title">
          Say <span className="serif">hello.</span>
        </h2>
        <ul className="ab-links">
          {socials.map((s) => (
            <li key={s.id}>
              <a href={s.href} className="ab-link" target={s.id === 'email' ? undefined : '_blank'} rel="noreferrer" data-cursor="link">
                <span className="label">{s.label}</span>
                <span className="ab-link-handle">{s.handle}</span>
                <ArrowUpRight size={16} aria-hidden />
              </a>
            </li>
          ))}
          <li>
            <a href={profile.resumeUrl} download className="ab-link" data-cursor="link">
              <span className="label">Résumé</span>
              <span className="ab-link-handle">Download PDF</span>
              <ArrowDown size={16} aria-hidden />
            </a>
          </li>
        </ul>
      </section>
    </main>
  );
}
