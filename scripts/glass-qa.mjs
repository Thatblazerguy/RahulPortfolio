// Dev QA for the liquid-glass layer: crops of the side nav and each glass card in view,
// at rest and with the pointer over them, plus frame timing while the pointer moves.
// usage: PORT=5188 node scripts/glass-qa.mjs <outPrefix> [WxH] [query, e.g. glass=off]
import puppeteer from 'puppeteer-core';
const [, , out = 'glass', size = '1440x900', query = ''] = process.argv;
const [w, h] = size.split('x').map(Number);
const base = 'http://localhost:' + (process.env.PORT || 5188);
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 2 });
const logs = [];
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
await page.goto(base + '/' + (query ? '?' + query : ''), { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 2500));
console.log('lg', await page.evaluate(() => window.__lg && { tier: __lg.tier, count: __lg.count() }));

const crop = async (name, sel, pad = 24) => {
  const box = await page.evaluate(
    (sel, pad) => {
      const el = [...document.querySelectorAll(sel)].find((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
      });
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.max(0, r.left - pad), y: Math.max(0, r.top - pad) + scrollY, width: Math.min(innerWidth, r.width + pad * 2), height: r.height + pad * 2 };
    },
    sel,
    pad,
  );
  if (!box) return console.log('missing', sel);
  await page.screenshot({ path: `${out}-${name}.png`, clip: box });
  console.log(`${out}-${name}.png`);
};
const centre = (sel) =>
  page.evaluate((sel) => {
    const el = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0);
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }, sel);
const scrollTo = async (sel) => {
  await page.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: 'center' }), sel);
  await new Promise((r) => setTimeout(r, 1800));
};

await page.mouse.move(w - 5, h - 5);
await new Promise((r) => setTimeout(r, 400));
await crop('nav-rest', '.sidenav', 30);
const c = await centre('.sn-capsule');
await page.mouse.move(c.x, c.y - c.h / 2 + 30);
await new Promise((r) => setTimeout(r, 500));
await crop('nav-hover', '.sidenav', 30);

for (const sel of ['.xp-card', '.jr-card', '.sc-pane', '.ct-card']) {
  await page.mouse.move(w - 5, 5);
  await scrollTo(sel);
  const name = sel.slice(1);
  await crop(`${name}-rest`, sel);
  const p = await centre(sel);
  await page.mouse.move(p.x + p.w * 0.3, p.y - p.h * 0.3);
  await new Promise((r) => setTimeout(r, 500));
  await crop(`${name}-hover`, sel);
  // frame timing while the pointer sweeps across the card
  const framesP = page.evaluate(() => {
    const d = [];
    let t = performance.now();
    let n = 0;
    return new Promise((res) => {
      const f = (now) => {
        d.push(now - t);
        t = now;
        if (++n < 90) requestAnimationFrame(f);
        else res(d);
      };
      requestAnimationFrame(f);
    });
  }).catch(() => []);
  const sweep = (async () => {
    for (let i = 0; i <= 60; i++) {
      await page.mouse.move(p.x - p.w / 2 + (p.w * i) / 60, p.y + Math.sin(i / 6) * p.h * 0.3);
      await new Promise((r) => setTimeout(r, 16));
    }
  })();
  await sweep;
  const frames = await framesP;
  const sorted = [...frames].sort((a, b) => a - b);
  if (sorted.length) console.log(name, 'frame p50', sorted[sorted.length >> 1].toFixed(1), 'p95', sorted[Math.floor(sorted.length * 0.95)].toFixed(1));
  await page.mouse.down();
  await new Promise((r) => setTimeout(r, 140));
  await crop(`${name}-press`, sel);
  await page.mouse.up();
}
console.log(logs.slice(0, 15).join('\n') || 'no console errors');
await browser.close();
