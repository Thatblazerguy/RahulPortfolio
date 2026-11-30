import { ArrowUpRight, Award, BadgeCheck, Trophy, Users } from 'lucide-react';
import { Reveal, RevealLines } from '../interactions/Reveal';
import { lanes, practices } from '../../data/stack';
import { achievements } from '../../data/achievements';
import { certifications } from '../../data/certifications';
import { socials } from '../../data/social';
import contributions from '../../data/contributions.json';
import './toolkit-mobile.css';

const ICONS: Record<string, typeof Trophy> = { adhikshana: Trophy, hackathon: Award, ritmunsoc: Users, school: Users };

/**
 * Chapter 05 on phones. Plain groups instead of the desktop glass console and
 * folders: the stack by purpose, then awards and certifications as short lists.
 * The contribution count comes from the build-time snapshot (no fetch on phones).
 */
export function ToolkitMobile() {
  const gh = socials.find((s) => s.id === 'github')!;
  return (
    <section id="toolkit" className="mt" data-stage="9" aria-labelledby="mt-title">
      <div className="shell">
        <header className="mt-head">
          <p className="label">
            <span className="chapter-n">05</span> / Technology, awards &amp; certifications
          </p>
          <RevealLines
            as="h2"
            className="h2 mt-heading"
            lines={[
              <span key="a" id="mt-title">
                Tools, recognition
              </span>,
              <span key="b">
                and <span className="serif">credentials.</span>
              </span>,
            ]}
          />
        </header>

        <a className="mt-commits" href={gh.href} target="_blank" rel="noreferrer">
          <span className="mt-commits-v">{contributions.total}</span>
          <span className="mt-commits-l">
            contributions in the last year
            <small>{gh.handle} on GitHub</small>
          </span>
          <ArrowUpRight aria-hidden />
        </a>

        <div className="mt-block">
          <h3 className="mt-sub label">Stack, by purpose</h3>
          <dl className="mt-lanes">
            {lanes.map((l) => (
              <Reveal key={l.id} y={10} className="mt-lane">
                <dt>
                  {l.label}
                  <small>{l.use}</small>
                </dt>
                <dd>
                  <ul className="mt-chips">
                    {l.tools.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </dd>
              </Reveal>
            ))}
          </dl>
          <p className="mt-practices">
            <span className="label">Also practising</span>
            {practices.join(' · ')}
          </p>
        </div>

        <div className="mt-block">
          <h3 className="mt-sub label">Awards &amp; achievements</h3>
          <ul className="mt-list">
            {achievements.map((a) => {
              const Icon = ICONS[a.id] ?? Award;
              return (
                <li key={a.id} className="mt-row">
                  <Icon className="mt-row-icon" aria-hidden />
                  <span>
                    <span className="mt-row-kind label">
                      {a.kind}
                      {a.meta && ` · ${a.meta}`}
                    </span>
                    <strong className="mt-row-title">{a.title}</strong>
                    <span className="mt-row-detail">{a.detail}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-block">
          <h3 className="mt-sub label">Certifications</h3>
          <ul className="mt-list">
            {certifications.map((c) => {
              const body = (
                <>
                  <BadgeCheck className="mt-row-icon" aria-hidden />
                  <span>
                    <span className="mt-row-kind label">{c.issuer}</span>
                    <strong className="mt-row-title">{c.title}</strong>
                  </span>
                  {c.url && <ArrowUpRight className="mt-row-go" aria-hidden />}
                </>
              );
              return (
                <li key={c.id}>
                  {c.url ? (
                    <a className="mt-row" href={c.url} target="_blank" rel="noreferrer">
                      {body}
                    </a>
                  ) : (
                    <span className="mt-row">{body}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
