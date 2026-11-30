import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { profile } from '../../data/profile';
import { socials } from '../../data/social';
import { RevealLines, Reveal } from '../interactions/Reveal';
import { Portrait } from './Portrait';

/** Sequence 06a — About. Editorial split: portrait / introduction. */
export function AboutSection() {
  const { about, education } = profile;
  return (
    <section id="about" className="about section" aria-labelledby="about-title">
      <div className="shell">
        <div className="section-tag label">
          <span className="idx">06</span> / About
        </div>

        <div className="about-grid">
          <Reveal className="about-portrait">
            <Portrait />
          </Reveal>

          <div className="about-copy">
            <RevealLines
              as="h2"
              className="h2 balance"
              lines={[
                <span key="1" id="about-title">
                  Curious by nature.
                </span>,
                <span key="2">
                  A builder <span className="serif">by choice.</span>
                </span>,
              ]}
            />
            <Reveal className="about-text">
              {about.paragraphs.map((p) => (
                <p key={p} className="pretty">
                  {p}
                </p>
              ))}
            </Reveal>

            <Reveal className="about-facts">
              <dl>
                <div>
                  <dt className="label">Education</dt>
                  <dd>
                    {education.degree}, {education.field}
                    <span className="muted"> — {education.school}, {education.years}</span>
                  </dd>
                </div>
                <div>
                  <dt className="label">Location</dt>
                  <dd>{profile.locationLong}</dd>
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
                  <dt className="label">Elsewhere</dt>
                  <dd className="about-socials">
                    {socials.map((s) => (
                      <a key={s.id} href={s.href} className="ulink" target={s.id === 'email' ? undefined : '_blank'} rel="noreferrer" data-cursor="link">
                        {s.label}
                      </a>
                    ))}
                  </dd>
                </div>
              </dl>
              <Link to="/about" className="btn btn-ghost about-more" data-cursor="link">
                More about me <ArrowRight className="arrow-r" aria-hidden />
              </Link>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
