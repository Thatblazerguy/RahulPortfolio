import './artworks.css';

/**
 * Illustrative compositions for projects without public screenshots.
 * They depict the documented structure (pipeline stages, output sections,
 * price labels) using skeleton lines — never invented interface content.
 */

export function ScribeArtwork({ large = false }: { large?: boolean }) {
  const bars = Array.from({ length: large ? 72 : 48 }, (_, i) => 0.25 + Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21)) * 0.75);
  return (
    <div className={`art art-scribe${large ? ' art--large' : ''}`} role="img" aria-label="Illustration of the Meeting Scribe pipeline: an audio waveform split by speaker, a transcript, and extracted decisions and action items.">
      <div className="art-scribe-glow" />
      <div className="art-panel art-scribe-audio glass">
        <div className="art-row">
          <span className="art-label">Audio · 16 kHz mono</span>
          <span className="art-label art-dim">on-device</span>
        </div>
        <div className="art-wave">
          {bars.map((h, i) => (
            <i key={i} style={{ ['--h' as string]: h, ['--d' as string]: `${(i % 12) * 0.09}s` }} className={i % 17 < 7 ? 'spk-a' : i % 17 < 12 ? 'spk-b' : 'spk-c'} />
          ))}
        </div>
        <div className="art-row art-speakers">
          <span><b className="spk-a" /> Speaker A</span>
          <span><b className="spk-b" /> Speaker B</span>
          <span><b className="spk-c" /> Speaker C</span>
        </div>
      </div>

      <div className="art-panel art-scribe-transcript glass">
        <span className="art-label">Transcript</span>
        {[0.92, 0.7, 0.84, 0.56, 0.78].map((w, i) => (
          <div key={i} className="art-line-row">
            <b className={['spk-a', 'spk-b', 'spk-a', 'spk-c', 'spk-b'][i]} />
            <span className="art-skel" style={{ width: `${w * 100}%` }} />
          </div>
        ))}
      </div>

      <div className="art-panel art-scribe-mom glass">
        <span className="art-label">Minutes of Meeting</span>
        {['Decisions', 'Action items', 'Owners & deadlines'].map((h, i) => (
          <div key={h} className="art-mom-block">
            <span className="art-mom-h">{h}</span>
            <span className="art-skel" style={{ width: `${[78, 64, 52][i]}%` }} />
            <span className="art-link">↳ source segment</span>
          </div>
        ))}
      </div>
      <span className="art-note">Illustrative — repository is private</span>
    </div>
  );
}

export function TripwiseArtwork({ large = false }: { large?: boolean }) {
  return (
    <div className={`art art-trip${large ? ' art--large' : ''}`} role="img" aria-label="Illustration of TripWise: an iridescent hero surface beside a monochrome day-by-day itinerary with labelled prices.">
      <div className="art-trip-iri" />
      <div className="art-trip-sheet">
        <div className="art-trip-head">
          <span className="art-trip-brand">TripWise</span>
          <span className="art-trip-pill">Fit to budget</span>
        </div>
        {['Day 1', 'Day 2', 'Day 3'].map((d, i) => (
          <div key={d} className="art-trip-day">
            <span className="art-trip-d">{d}</span>
            <div className="art-trip-slots">
              {[0, 1, 2].map((s) => (
                <span key={s} className="art-trip-slot" style={{ flexGrow: [3, 2, 4, 2, 3, 2, 4, 3, 2][i * 3 + s] }} />
              ))}
            </div>
          </div>
        ))}
        <div className="art-trip-prices">
          {['LIVE', 'SANDBOX', 'ESTIMATED'].map((l) => (
            <span key={l} className={`art-trip-tag art-trip-tag--${l.toLowerCase()}`}>
              {l}
            </span>
          ))}
        </div>
      </div>
      <span className="art-note art-note--dark">Illustrative — based on the documented design system</span>
    </div>
  );
}
