// Dev QA for the glass folders in chapter 04: rest, open, and a picked file.
// usage: node scripts/folders-qa.mjs <outPrefix> <w>x<h>   (dev server on PORT, default 5188)
import puppeteer from 'puppeteer-core';
const [, , out = 'folders', size = '1440x900'] = process.argv;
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

async function scrollToSel(sel, off) {
  await page.evaluate(
    async (sel, off) => {
      const t = document.querySelector(sel).getBoundingClientRect().top + scrollY - off;
      const s = scrollY;
      for (let k = 1; k <= 25; k++) {
        scrollTo(0, s + ((t - s) * k) / 25);
        await new Promise((r) => requestAnimationFrame(r));
      }
    },
    sel,
    off,
  );
  await wait(3000);
}

await scrollToSel('.tk-split', 60);
await page.screenshot({ path: `${out}-rest.png` });
console.log(
  JSON.stringify(
    await page.evaluate(() => ({
      roots: [...document.querySelectorAll('.gf-root')].map((r) => ({
        w: Math.round(r.getBoundingClientRect().width),
        entered: r.hasAttribute('data-entered'),
        readyCanvases: r.querySelectorAll('canvas[data-ready]').length,
      })),
      overflowX: document.documentElement.scrollWidth > innerWidth,
    })),
  ),
);

await page.click('.tk-folio .gf-hit');
await wait(1400);
await page.screenshot({ path: `${out}-open.png` });

const sheets = await page.$$('.tk-folio:first-child .gf-sheet');
await sheets[sheets.length - 1].click();
await wait(700);
console.log('active row:', await page.evaluate(() => document.querySelector('.tk-row.is-active h3')?.textContent ?? 'none'));
await page.screenshot({ path: `${out}-picked.png` });

console.log(logs.slice(0, 15).join('\n') || 'no console errors');
await browser.close();
