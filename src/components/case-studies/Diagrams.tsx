import { motion } from 'motion/react';
import type { Chart, Layer, Project } from '../../data/projects';

/** Horizontal bar chart from verified README figures. Accessible as a table. */
export function BarChart({ chart }: { chart: Chart }) {
  const max = Math.max(...chart.bars.map((b) => b.value));
  return (
    <figure className="cs-chart">
      <figcaption className="cs-chart-head">
        <span className="cs-chart-title">{chart.title}</span>
        <span className="label">{chart.lowerIsBetter ? 'Lower is better' : 'Higher is better'}</span>
      </figcaption>
      <div className="cs-bars" role="table" aria-label={chart.title}>
        {chart.bars.map((b, i) => (
          <div key={b.label} className="cs-bar-row" role="row" data-highlight={b.highlight ?? false}>
            <span className="cs-bar-label" role="rowheader">
              {b.label}
            </span>
            <span className="cs-bar-track" role="cell">
              <motion.span
                className="cs-bar-fill"
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: b.value / max }}
                viewport={{ once: true, margin: '-10% 0px' }}
                transition={{ duration: 1.2, delay: 0.1 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              />
            </span>
            <span className="cs-bar-value mono" role="cell">
              {b.value.toFixed(3)}
            </span>
          </div>
        ))}
      </div>
      <p className="cs-chart-foot">
        <span>{chart.caption}</span>
        <span className="label">Source: {chart.source}</span>
      </p>
    </figure>
  );
}

export function DataTable({ head, rows, source }: { head: string[]; rows: string[][]; source: string }) {
  return (
    <figure className="cs-table-wrap">
      <div className="cs-table-scroll" tabIndex={0} role="region" aria-label="Data table">
        <table className="cs-table">
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]}>
                {r.map((c, i) => (i === 0 ? <th key={i} scope="row">{c}</th> : <td key={i}>{c}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="label">Source: {source}</figcaption>
    </figure>
  );
}

/** Information architecture as a navigable tree. */
export function IATree({ ia }: { ia: Project['caseStudy']['ia'] }) {
  return (
    <figure className="cs-ia" aria-label={`Information architecture of ${ia.root}`}>
      <div className="cs-ia-root">
        <span className="cs-ia-node cs-ia-node--root">{ia.root}</span>
      </div>
      <ul className="cs-ia-groups">
        {ia.groups.map((g, i) => (
          <motion.li
            key={g.name}
            className="cs-ia-group"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: i * 0.06 }}
          >
            <span className="cs-ia-node">{g.name}</span>
            <ul>
              {g.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          </motion.li>
        ))}
      </ul>
    </figure>
  );
}

/** Layered technical architecture: top = user-facing, bottom = data. */
export function ArchitectureStack({ layers, caption }: { layers: Layer[]; caption: string }) {
  return (
    <figure className="cs-arch">
      <ol className="cs-arch-layers">
        {layers.map((l, i) => (
          <motion.li
            key={l.name}
            className="cs-arch-layer"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: i * 0.08 }}
            style={{ ['--i' as string]: i }}
          >
            <span className="cs-arch-idx mono">L{i + 1}</span>
            <span className="cs-arch-name">{l.name}</span>
            <span className="cs-arch-items">
              {l.items.map((it) => (
                <span key={it} className="chip">
                  {it}
                </span>
              ))}
            </span>
          </motion.li>
        ))}
      </ol>
      <figcaption className="muted">{caption}</figcaption>
    </figure>
  );
}
