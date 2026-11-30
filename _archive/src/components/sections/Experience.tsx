import { earlierLeadership, experience } from '../../data/experience';
import { RevealLines, Reveal } from '../interactions/Reveal';

/** Professional timeline. Progression within an organisation reads bottom-up. */
export function Experience() {
  return (
    <section id="experience" className="experience section" aria-labelledby="exp-heading">
      <div className="shell exp-layout">
        <div className="exp-side">
          <div className="section-tag label">
            <span className="idx">05</span> / Experience
          </div>
          <RevealLines
            as="h2"
            className="h2"
            lines={[
              <span key="1" id="exp-heading">
                Where I&rsquo;ve
              </span>,
              <span key="2">
                been <span className="serif">building.</span>
              </span>,
            ]}
          />
        </div>

        <div className="exp-main">
          {experience.map((org, oi) => (
            <Reveal key={org.org} delay={oi * 0.08} className="org">
              <header className="org-head">
                <h3 className="org-name">{org.org}</h3>
                <span className="label">{org.kind}</span>
              </header>
              <ol className="roles">
                {org.roles.map((r) => (
                  <li key={r.title} className="role" data-current={r.current ?? false}>
                    <span className="role-node" aria-hidden />
                    <div className="role-body">
                      <span className="role-title">{r.title}</span>
                      {r.notes.length > 0 && (
                        <ul className="role-notes">
                          {r.notes.map((n) => (
                            <li key={n}>{n}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <span className="role-dates mono">
                      <time>{r.start}</time> — <time>{r.end}</time>
                      {r.current && <span className="role-now">Now</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </Reveal>
          ))}

          <Reveal className="org org--earlier">
            <header className="org-head">
              <h3 className="org-name org-name--small">Earlier leadership</h3>
              <span className="label">
                {earlierLeadership.org} · {earlierLeadership.place}
              </span>
            </header>
            <ul className="earlier-list">
              {earlierLeadership.roles.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
