// Pulls genuine project screenshots from Rahul's public GitHub repos and
// writes optimised WebP files into public/images. Re-run any time: `npm run assets`.
import sharp from 'sharp';
import { mkdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';

const RAW = 'https://raw.githubusercontent.com/Thatblazerguy';
const OUT = path.resolve('public/images');

const jobs = [
  ...['landing', 'landing-strategy', 'pitwall', 'pitwall-strategy', 'weekend', 'hub', 'engineering', 'drivers', 'standings', 'finance', 'academy', 'fia', 'fia-library']
    .map((n) => [`${RAW}/f1principalsim/HEAD/assets/screenshots/${n}.png`, `projects/f1-principal/${n}.webp`]),
  ...['dashboard', 'player-profile', 'matchup', 'scouting', 'match-centre', 'simulator', 'venue']
    .map((n) => [`${RAW}/CricketPerformanceIntelligence/HEAD/docs/screenshots/${n}.png`, `projects/cricket-intelligence/${n}.webp`]),
  ...['hero', 'features', 'dashboard', 'copilot', 'investor-intel', 'weekly-digest', 'heartbeat-log', 'signin']
    .map((n) => [`${RAW}/VentureScope/HEAD/docs/screenshots/${n}.png`, `projects/venturescope/${n}.webp`]),
  [`${RAW}/RITMUNUI/HEAD/RITMUNLogo.png`, 'experiments/ritmun-logo.webp'],
  [`${RAW}/RITMUNUI/HEAD/Rahul.jpg`, 'profile/rahul.webp'],
];

const force = process.argv.includes('--force');
for (const [url, rel] of jobs) {
  const dest = path.join(OUT, rel);
  if (!force) { try { await access(dest); continue; } catch {} }
  const res = await fetch(url);
  if (!res.ok) { console.warn('skip', res.status, url); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(path.dirname(dest), { recursive: true });
  const img = sharp(buf).rotate();
  const meta = await img.metadata();
  const out = await img.resize({ width: rel.startsWith("profile") ? 1100 : Math.min(meta.width ?? 1800, 1800), withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  await writeFile(dest, out);
  console.log(rel, `${meta.width}x${meta.height}`, Math.round(out.length / 1024) + 'KB');
}
