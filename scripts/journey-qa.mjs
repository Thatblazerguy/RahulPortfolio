// Dev QA for the chapter-03 GeoGlobe: one shot per stage, plus the Dubai → Bengaluru flight mid-air.
// usage: node scripts/journey-qa.mjs <outPrefix> <w>x<h>   (dev server on PORT, default 5188)
import puppeteer from 'puppeteer-core';
const [, , out = 'journey', size = '1440x900'] = process.argv;
const [w, h] = size.split('x').map(Number);
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: w < 700, hasTouch: w < 700 });
const logs = [];
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
await page.goto('http://localhost:' + (process.env.PORT || 5188) + '/', { waitUntil: 'networkidle0' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await wait(2500);

/** Scrolls so the middle of `sel` sits at the middle of the viewport. */
async function centre(sel) {
  await page.evaluate(async (sel) => {
    const r = document.querySelector(sel).getBoundingClientRect();
    const t = r.top + scrollY + r.height / 2 - innerHeight / 2;
    const s = scrollY;
    for (let k = 1; k <= 25; k++) {
      scrollTo(0, s + ((t - s) * k) / 25);
      await new Promise((res) => requestAnimationFrame(res));
    }
  }, sel);
}
const state = () =>
  page.evaluate(() => {
    const g = document.querySelector('[data-slot="geo-globe"]');
    const r = g?.getBoundingClientRect();
    return {
      globe: r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      caption: document.querySelector('.jr-globe-cap')?.textContent,
      markers: [...document.querySelectorAll('[data-slot="geo-globe"] button[aria-pressed]')].map((b) => `${b.getAttribute('aria-label')} @ ${b.style.transform} o=${b.style.opacity}`),
      overflowX: document.documentElement.scrollWidth > innerWidth,
    };
  });

await centre('.jr--uae');
await wait(2200);
await page.screenshot({ path: `${out}-1-uae.png` });
console.log('uae', JSON.stringify(await state()));

await centre('.jr--move');
await wait(1050); // turn (≈0.45 s) + take-off + part of the flight
await page.screenshot({ path: `${out}-2-flight.png` });
await wait(1600);
await page.screenshot({ path: `${out}-3-landed.png` });
// frame rate while the next flight is in the air (headless Chrome, so a rough guide only)
const fps = await page.evaluate(
  () =>
    new Promise((done) => {
      let frames = 0;
      let worst = 0;
      let last = performance.now();
      const start = last;
      const tick = (now) => {
        frames++;
        worst = Math.max(worst, now - last);
        last = now;
        if (now - start < 1500) requestAnimationFrame(tick);
        else done({ fps: Math.round((frames * 1000) / (now - start)), worstFrameMs: Math.round(worst) });
      };
      requestAnimationFrame(tick);
    }),
);
console.log('frames', JSON.stringify(fps));
console.log('move', JSON.stringify(await state()));

await centre('.jr--blr');
await wait(2200);
await page.screenshot({ path: `${out}-4-blr.png` });
console.log('blr', JSON.stringify(await state()));

console.log(logs.slice(0, 15).join('\n') || 'no console errors');
await browser.close();
