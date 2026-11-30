import { useCallback, useState } from 'react';
import { projects } from '../../data/projects';
import { RevealLines, Reveal } from '../interactions/Reveal';
import { ProjectFeature } from './ProjectFeature';
import { Experiments } from './Experiments';
import './work.css';

/** Sequence 03 — Selected work. The installation becomes an exhibition corridor. */
export function WorkSection() {
  const [active, setActive] = useState(0);
  const onActive = useCallback((i: number) => setActive(i), []);

  return (
    <section id="work" className="work section" data-stage="3" aria-labelledby="work-title">
      <div className="shell">
        <div className="section-tag label">
          <span className="idx">02</span> / Selected work
        </div>
        <div className="work-head">
          <RevealLines
            as="h2"
            className="h2 work-title"
            lines={[
              <span key="1" id="work-title">
                Selected
              </span>,
              <span key="2">
                <span className="serif">work</span> <sup className="work-count mono">({String(projects.length).padStart(2, '0')})</sup>
              </span>,
            ]}
          />
          <Reveal className="work-intro">
            <p className="lead pretty">
              Five products across sport, AI and decision support, built around one principle: real problem in, computed numbers out.
            </p>
            <ol className="work-index" aria-label="Project index">
              {projects.map((p, i) => (
                <li key={p.slug} data-active={active === i}>
                  <a href={`#p-${p.slug}`} className="label" data-cursor="link">
                    <span className="idx">{p.index}</span> {p.name}
                  </a>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>

        <div className="work-list">
          {projects.map((p, i) => (
            <ProjectFeature key={p.slug} project={p} i={i} active={active === i} onActive={onActive} />
          ))}
        </div>

        <Experiments />
      </div>
    </section>
  );
}
