import { capabilities } from '../../data/capabilities';
import { RevealLines, Reveal } from '../interactions/Reveal';

/** Sequence 05 — Capabilities. Modular editorial composition, no proficiency bars. */
export function Capabilities() {
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  return (
    <section id="capabilities" className="capabilities section" data-stage="5" aria-labelledby="cap-title">
      <div className="shell">
        <div className="section-tag label">
          <span className="idx">04</span> / Capabilities
        </div>
        <div className="cap-head">
          <RevealLines
            as="h2"
            className="h2 balance"
            lines={[
              <span key="1" id="cap-title">
                Curious across disciplines.
              </span>,
              <span key="2">
                <span className="serif">Precise</span> in execution.
              </span>,
            ]}
          />
          <Reveal>
            <p className="lead cap-note pretty">
              Design is the centre of gravity. Engineering, product and data are how the design survives contact with reality.
            </p>
          </Reveal>
        </div>

        <div className="cap-grid">
          {capabilities.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.06} className={`cap cap--${c.id}`}>
              <article onPointerMove={onMove} className="cap-inner" aria-labelledby={`cap-${c.id}`}>
                <header className="cap-top">
                  <span className="mono cap-idx">{c.index}</span>
                  {i === 0 && <span className="chip cap-primary">Primary</span>}
                </header>
                <h3 id={`cap-${c.id}`} className="cap-title">
                  {c.title}
                </h3>
                <p className="cap-blurb">{c.blurb}</p>
                <ul className="cap-items">
                  {c.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
                <p className="cap-seen label">
                  Seen in <span>{c.seenIn.join(' · ')}</span>
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
