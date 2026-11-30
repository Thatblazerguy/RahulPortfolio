// Generates public/og-image.jpg (from the live hero render) and a placeholder
// résumé PDF built only from verified data. Requires `npm run dev` on :5173.
//   node scripts/generate-assets.mjs
// Replace public/resume/Rahul-Rajkumar-Resume.pdf with your real résumé any time.
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=metal', '--hide-scrollbars'] });

/* ── OG image ── */
{
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 2 });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.addStyleTag({ content: '.dock-wrap,.topbar,.hero-rail,.hero-foot,.hero-progress{display:none!important}' });
  await page.evaluate(async () => {
    for (let k = 1; k <= 20; k++) { scrollTo(0, (innerHeight * 0.5 * k) / 20); await new Promise((r) => requestAnimationFrame(r)); }
  });
  await new Promise((r) => setTimeout(r, 4000));
  const png = await page.screenshot({ type: 'png' });
  await sharp(png).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile('public/og-image.jpg');
  console.log('public/og-image.jpg');
  await page.close();
}

/* ── Résumé (verified data only) ── */
{
  const page = await browser.newPage();
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  const data = await page.evaluate(async () => {
    const [{ profile }, { experience, earlierLeadership }, { projects, experiments }, { capabilities }] = await Promise.all([
      import('/src/data/profile.ts'),
      import('/src/data/experience.ts'),
      import('/src/data/projects.ts'),
      import('/src/data/capabilities.ts'),
    ]);
    return { profile, experience, earlierLeadership, projects, experiments, capabilities };
  });
  const { profile: p, experience, earlierLeadership, projects, capabilities } = data;
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 16mm 16mm 14mm; }
    body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; color: #111; font-size: 9.6pt; line-height: 1.42; }
    h1 { font-size: 22pt; letter-spacing: -0.02em; margin: 0; font-weight: 600; }
    .sub { color: #555; margin: 2px 0 10px; }
    .contact { font-size: 8.6pt; color: #333; display: flex; gap: 14px; flex-wrap: wrap; padding-bottom: 10px; border-bottom: 1px solid #ddd; }
    h2 { font-size: 8pt; letter-spacing: 0.14em; text-transform: uppercase; color: #548BFF; margin: 14px 0 6px; font-weight: 600; }
    .row { display: flex; justify-content: space-between; gap: 12px; }
    .muted { color: #666; } b { font-weight: 600; }
    .item { margin: 0 0 7px; } .item p { margin: 2px 0 0; color: #333; }
    ul { margin: 2px 0 0; padding-left: 14px; } li { margin: 1px 0; }
    .skills div { margin: 2px 0; }
  </style></head><body>
    <h1>${esc(p.name)}</h1>
    <div class="sub">${esc(p.role)} · ${esc(p.locationLong)}</div>
    <div class="contact"><span>${esc(p.email)}</span><span>github.com/Thatblazerguy</span><span>linkedin.com/in/rahul-rajkumar-893143345</span><span>${esc(p.siteUrl.replace('https://', ''))}</span></div>
    <h2>Profile</h2><div>${esc(p.intro)}</div>
    <h2>Experience</h2>
    ${experience.map((o) => `<div class="item"><b>${esc(o.org)}</b> <span class="muted">— ${esc(o.kind)}</span>${o.roles.map((r) => `<div class="row"><span>${esc(r.title)}</span><span class="muted">${esc(r.start)} – ${esc(r.end)}</span></div>`).join('')}</div>`).join('')}
    <div class="item"><b>${esc(earlierLeadership.org)}</b> <span class="muted">— ${esc(earlierLeadership.place)}</span><div class="muted">${earlierLeadership.roles.map(esc).join(' · ')}</div></div>
    <h2>Education</h2>
    <div class="row"><span><b>${esc(p.education.degree)}, ${esc(p.education.field)}</b> — ${esc(p.education.school)}</span><span class="muted">${esc(p.education.years)}</span></div>
    <h2>Selected projects</h2>
    ${projects.map((x) => `<div class="item"><div class="row"><b>${esc(x.name)}</b><span class="muted">${esc(x.category)}</span></div><p>${esc(x.summary)}</p><p class="muted">${esc(x.stack.slice(0, 7).join(' · '))}</p></div>`).join('')}
    <h2>Capabilities</h2>
    <div class="skills">${capabilities.map((c) => `<div><b>${esc(c.title)}:</b> ${esc(c.items.join(', '))}</div>`).join('')}</div>
  </body></html>`;
  await page.setContent(html, { waitUntil: 'load' });
  await mkdir('public/resume', { recursive: true });
  await page.pdf({ path: 'public/resume/Rahul-Rajkumar-Resume.pdf', format: 'A4', printBackground: true });
  console.log('public/resume/Rahul-Rajkumar-Resume.pdf');
}

await browser.close();
