// Dev QA: screenshot the chapter-04 stack console (commit log + stack lanes).
// usage: PORT=5199 node scripts/stack-qa.mjs <outPrefix> <w>x<h> [reduce]
import puppeteer from 'puppeteer-core';
const [, , out = "stack", size = '1440x900', reduce] = process.argv;
const [w, h] = size.split('x').map(Number);
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: w < 700 });
if (reduce) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
const logs = [];
page.on('console', (m) => m.type() === 'error' && logs.push(m.text()));
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
await page.goto('http://localhost:' + (process.env.PORT || 5199) + '/', { waitUntil: 'networkidle0' });
await page.evaluate(async () => {
  const el = document.getElementById("toolkit").querySelector(".sc");
  const target = el.getBoundingClientRect().top + scrollY - 40;
  for (let k = 1; k <= 30; k++) { scrollTo(0, (target * k) / 30); await new Promise((r) => requestAnimationFrame(r)); }
});
await new Promise((r) => setTimeout(r, 2500));
const card = await page.$('#toolkit .sc-pane');
await card.screenshot({ path: `${out}-card.png` });
await page.screenshot({ path: `${out}-view.png` });
const info = await page.evaluate(() => ({
  cols: getComputedStyle(document.querySelector('.sc-grid')).getPropertyValue('--cols'),
  sub: document.querySelector('.sc-total').textContent,
  overflowX: document.documentElement.scrollWidth > innerWidth,
}));
console.log(JSON.stringify(info), logs.join('\n') || 'no console errors');
await browser.close();
