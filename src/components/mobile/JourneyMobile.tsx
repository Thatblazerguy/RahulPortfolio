import { motion, useReducedMotion } from 'motion/react';
import { Reveal, RevealLines } from '../interactions/Reveal';
import { cgpa, journeyHeadline, places, routeDistance, school, university } from '../../data/academics';
import './journey-mobile.css';

/** DXB → BLR as a line that draws once when it scrolls into view (transform only). */
function Route() {
  const reduce = useReducedMotion();
  return (
    <div className="mj-route" aria-hidden>
      <span className="mj-code">DXB</span>
      <span className="mj-route-track">
        <motion.i
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: '0px 0px -20% 0px' }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </span>
      <span className="mj-code">BLR</span>
    </div>
  );
}

function Score({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <div className="mj-score">
      <span className="mj-score-v">
        {value}
        <small>{unit}</small>
      </span>
      <span className="label">{label}</span>
    </div>
  );
}

/**
 * Chapter 04 on phones: UAE → Bengaluru as a plain vertical timeline. No pinned
 * globe; the three results (Class X, Class XII, CGPA) are the largest type here.
 */
export function JourneyMobile() {
  return (
    <section id="journey" className="mj" data-stage="6" aria-labelledby="mj-title">
      <div className="shell">
        <header className="mj-head">
          <p className="label">
            <span className="chapter-n">04</span> / My journey
          </p>
          <RevealLines
            as="h2"
            className="h2 mj-heading"
            lines={journeyHeadline.map((l, i) => (
              <span key={l} className={i === 2 ? 'serif' : undefined} id={i === 0 ? 'mj-title' : undefined}>
                {l}
              </span>
            ))}
          />
        </header>

        <ol className="mj-line">
          <li className="mj-stop">
            <Reveal y={14}>
              <p className="mj-when label">
                <span className="mj-tag">Stage 01 · UAE</span> {school.years}
              </p>
              <h3 className="mj-title">{school.name}</h3>
              <p className="mj-place">{school.place}</p>
              <div className="mj-scores">
                {school.results.map((r) => (
                  <Score key={r.label} value={r.value} unit={r.unit} label={`${r.label} · ${r.board}`} />
                ))}
              </div>
              <p className="mj-note">{school.leadership.join(' · ')}</p>
            </Reveal>
          </li>

          <li className="mj-stop">
            <Reveal y={14}>
              <p className="mj-when label">
                <span className="mj-tag">Stage 02 · The move</span> 2024
              </p>
              <h3 className="mj-title">
                {places.dubai.label} <span className="mj-arrow">→</span> {places.bengaluru.label}
              </h3>
              <p className="mj-place">{routeDistance}</p>
              <Route />
              <p className="mj-line-copy pretty">Ten years of school in the UAE, then a new city and a new discipline: Computer Science.</p>
            </Reveal>
          </li>

          <li className="mj-stop mj-stop--now">
            <Reveal y={14}>
              <p className="mj-when label">
                <span className="mj-tag">Stage 03 · Bengaluru</span> {university.years}
              </p>
              <h3 className="mj-title">{university.name}</h3>
              <p className="mj-place">{university.course}</p>
              <div className="mj-scores">
                <Score value={cgpa.value} unit={`/ ${cgpa.scale}`} label={cgpa.label} />
              </div>
              <p className="mj-line-copy pretty">Where computer science started meeting design, engineering and product development.</p>
            </Reveal>
          </li>
        </ol>
      </div>
    </section>
  );
}
