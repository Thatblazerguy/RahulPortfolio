// Phone posters: the instant first paint (and no-WebGL fallback) for the phone hero
// installation and the three project objects. Requires the dev server.
// usage: PORT=5188 node scripts/mobile-posters.mjs
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const base = 'http://localhost:' + (process.env.PORT || 5173) + '/';
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(base, { waitUntil: 'networkidle0' });

// 1. Hero installation, no HTML chrome.
const chrome = await page.addStyleTag({
  content: '.hero-inner,.hero-rail,.hero-progress,.hero-scrim,.topbar,.mtab,.topline,.grain,.pgi-poster{display:none!important}',
});
await new Promise((r) => setTimeout(r, 5000));
await sharp(await page.screenshot()).resize(780, 1688).webp({ quality: 82 }).toFile('public/images/hero/installation-poster-mobile.webp');
console.log('installation-poster-mobile');
await chrome.evaluate((el) => el.remove());

// 2. Project objects, on a transparent background.
await page.addStyleTag({
  content: 'html,body,*{background:transparent!important;box-shadow:none!important}.pgi,.grain,.topbar,.mtab,.topline,.mp-object-hint,.mp-poster{display:none!important}',
});
const kinds = await page.evaluate(() => [...document.querySelectorAll('.mp-object img.mp-poster')].map((i) => i.getAttribute('src').match(/object-(\w+)\./)[1]));
for (let i = 0; i < kinds.length; i++) {
  await page.evaluate((i) => document.querySelectorAll('.mp-object')[i].scrollIntoView({ block: 'center' }), i);
  await page.waitForFunction((i) => document.querySelectorAll('.mp-object')[i].dataset.ready === 'true', { timeout: 15000 }, i);
  await new Promise((r) => setTimeout(r, 2500));
  const el = (await page.$$('.mp-object'))[i];
  const png = await el.screenshot({ omitBackground: true });
  await sharp(png).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/images/mobile/object-${kinds[i]}.webp`);
  console.log('object-' + kinds[i]);
}
await browser.close();
