import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { profile } from '../data/profile';
import { socials } from '../data/social';
import { capabilities } from '../data/capabilities';
import { experience, earlierLeadership } from '../data/experience';
import { projects } from '../data/projects';
import { RevealLines, Reveal } from '../components/interactions/Reveal';
import { Portrait } from '../components/sections/Portrait';
import { useDocumentMeta } from '../lib/useDocumentMeta';
import '../components/sections/sections.css';
import './about.css';

export default function About() {
  useDocumentMeta({
    title: 'About',
    description: 'About Rahul Rajkumar — Computer Science undergraduate at Ramaiah Institute of Technology and Product Manager at SOYL AI, based in Bengaluru.',
    path: '/about',
  });
  const { about, education } = profile;

  return (
    <main id="main" className="about-page">
      <section className="shell ap-hero" aria-labelledby="ap-title">
        <span className="label">
          <span className="ap-idx">About</span> / {profile.name}
        </span>
        <RevealLines
          as="h1"
          immediate
          delay={0.1}
          className="display ap-title"
          lines={[
            <span key="1" id="ap-title">
              Curious by nature.
            </span>,
            <span key="2">
              A builder <span className="serif">by choice.</span>
            </span>,
          ]}
        />
      </section>

      <section className="shell ap-grid">
        <Reveal immediate delay={0.3} className="ap-portrait">
          <Portrait tall />
        </Reveal>
        <div className="ap-copy">
          {about.paragraphs.map((p, i) => (
            <Reveal key={p} delay={0.1 + i * 0.05}>
              <p className={i === 0 ? 'ap-lead pretty' : 'pretty'}>{p}</p>
            </Reveal>
          ))}
          <Reveal className="ap-principle">
            <span className="label">A working principle</span>
            <p className="serif">&ldquo;{about.principle}&rdquo;</p>
          </Reveal>
        </div>
      </section>

      <section className="shell ap-facts" aria-label="At a glance">
        <dl>
          <div>
            <dt className="label">Now</dt>
            <dd>
              {experience[0].roles[0].title}, {experience[0].org}
              <span className="muted"> · {experience[1].roles[0].title}, {experience[1].org}</span>
            </dd>
          </div>
          <div>
            <dt className="label">Studying</dt>
            <dd>
              {education.degree}, {education.field}
              <span className="muted"> — {education.school} ({education.years})</span>
            </dd>
          </div>
          <div>
            <dt className="label">Based in</dt>
            <dd>{profile.locationLong}</dd>
          </div>
          <div>
            <dt className="label">Earlier</dt>
            <dd>
              {earlierLeadership.org}, {earlierLeadership.place}
              <span className="muted"> — {earlierLeadership.roles.slice(0, 2).join(', ')} and more</span>
            </dd>
          </div>
          <div>
            <dt className="label">Interests</dt>
            <dd className="about-interests">
              {about.interests.map((i) => (
                <span key={i} className="chip">
                  {i}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="label">Toolkit</dt>
            <dd className="ap-toolkit">
              {capabilities.map((c) => (
                <span key={c.id}>
                  <b>{c.title}</b> {c.items.slice(0, 5).join(', ')}
                </span>
              ))}
            </dd>
          </div>
        </dl>
      </section>

      <section className="shell ap-cta">
        <div className="ap-cta-col">
          <span className="label">Selected work</span>
          <ul>
            {projects.map((p) => (
              <li key={p.slug}>
                <Link to={`/work/${p.slug}`} className="ap-work" data-cursor="link">
                  <span className="mono">{p.index}</span>
                  <span>{p.name}</span>
                  <ArrowRight size={16} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="ap-cta-col">
          <span className="label">Get in touch</span>
          <ul>
            {socials.map((s) => (
              <li key={s.id}>
                <a href={s.href} className="ap-work" target={s.id === 'email' ? undefined : '_blank'} rel="noreferrer" data-cursor="link">
                  <span className="mono">{s.label}</span>
                  <span>{s.handle}</span>
                  <ArrowRight size={16} aria-hidden />
                </a>
              </li>
            ))}
            <li>
              <a href={profile.resumeUrl} download className="ap-work" data-cursor="link">
                <span className="mono">Résumé</span>
                <span>Download PDF</span>
                <ArrowDown size={16} aria-hidden />
              </a>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
