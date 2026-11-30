import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Reveal, RevealLines } from '../interactions/Reveal';
import { employer, leadership } from '../../data/experience';
import './experience.css';

/**
 * Chapter 05. SOYL AI as a left-to-right progression (all roles visible at once),
 * and a smaller, clearly separate extracurricular leadership panel.
 */
export function Experience() {
  const current = employer.roles.findIndex((r) => r.current);
  const [focus, setFocus] = useState<number | null>(null);
  const shown = focus ?? current;

  return (
    <section id="experience" className="xp section" data-stage="10" aria-labelledby="experience-title">
      <div className="shell">
        <header className="xp-head">
          <p className="label">
            <span className="xp-idx chapter-n">05</span> / Professional experience
          </p>
          <RevealLines
            as="h2"
            className="h2 xp-title"
            lines={[
              <span key="a" id="experience-title">
                Three roles,
              </span>,
              <span key="b">
                one <span className="serif">progression.</span>
              </span>,
            ]}
          />
        </header>

        <Reveal className="xp-card glass" y={20}>
          <div className="xp-org">
            <div>
              <h3 className="xp-org-name">{employer.org}</h3>
              <p className="xp-org-meta">
                <span>{employer.place}</span>
                <span>{employer.period}</span>
              </p>
            </div>
            <span className="xp-org-tag label">Employment</span>
          </div>

          {/* progression rail */}
          <ol className="xp-track" aria-label="Career progression at SOYL AI">
            {employer.roles.map((r, i) => (
              <li
                key={r.title}
                className="xp-role"
                data-active={shown === i || undefined}
                data-current={r.current || undefined}
                onPointerEnter={() => setFocus(i)}
                onPointerLeave={() => setFocus(null)}
              >
                <div className="xp-node" aria-hidden>
                  <i />
                  {i < employer.roles.length - 1 && <ArrowRight className="xp-step" />}
                </div>
                <p className="xp-dates label">
                  {r.start} — {r.end}
                  {r.current && <span className="xp-now">Current</span>}
                </p>
                <h4 className="xp-role-title">{r.title}</h4>
                <ul className="xp-notes">
                  {r.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Reveal>

        {/* Extracurricular leadership: visually secondary, never counted as employment */}
        <Reveal className="xp-lead" delay={0.1}>
          <div className="xp-lead-head">
            <span className="label">Extracurricular leadership</span>
            <span className="label xp-lead-note">Not employment</span>
          </div>
          <div className="xp-lead-grid">
            <div className="xp-lead-block">
              <p className="xp-lead-org">{leadership.club.org}</p>
              <p className="xp-lead-sub">{leadership.club.note}</p>
              <p className="xp-promo">
                <span className="xp-promo-from">
                  {leadership.club.roles[1].title}
                  <small>{leadership.club.roles[1].period}</small>
                </span>
                <ArrowRight aria-hidden />
                <span className="xp-promo-to">
                  {leadership.club.roles[0].title}
                  <small>{leadership.club.roles[0].period}</small>
                </span>
              </p>
            </div>
            <div className="xp-lead-block">
              <p className="xp-lead-org">School</p>
              <p className="xp-lead-sub">{leadership.school.org}</p>
              <ul className="xp-lead-roles">
                {leadership.school.roles.map((r) => (
                  <li key={r} className="chip">
                    {r}
                  </li>
                ))}
              </ul>
              <p className="xp-lead-also">Also: {leadership.school.organising.join(' · ')}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
