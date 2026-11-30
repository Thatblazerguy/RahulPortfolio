// Dev QA: screenshot the running site at given scroll fractions with real WebGL.
// usage: node scripts/shoot.mjs <path> <outPrefix> <w>x<h> <scrollY|frac,...>
import puppeteer from 'puppeteer-core';
const [, , path = '/', out = 'shot', size = '1440x900', stops = '0'] = process.argv;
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
await page.goto('http://localhost:' + (process.env.PORT || 5173) + path, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 3500));
const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
let i = 0;
for (const s of stops.split(',')) {
  const y = s.includes('.') ? Math.round(parseFloat(s) * total) : parseInt(s, 10);
  // scroll in steps so ScrollTrigger + damping settle like a real visitor
  await page.evaluate(async (target) => {
    const start = scrollY, n = 20;
    for (let k = 1; k <= n; k++) { scrollTo(0, start + ((target - start) * k) / n); await new Promise((r) => requestAnimationFrame(r)); }
  }, y);
  await new Promise((r) => setTimeout(r, 2200));
  const file = `${out}-${String(i++).padStart(2, '0')}.png`;
  await page.screenshot({ path: file });
  console.log(file, 'y=' + y, 'stage=' + (await page.evaluate(() => window.__stage?.() ?? '?')));
}
console.log(logs.slice(0, 15).join('\n') || 'no console errors');
await browser.close();
