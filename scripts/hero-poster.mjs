// Renders the live light installation (no HTML chrome) into poster images used
// as the instant first paint and the no-WebGL fallback. Requires `npm run dev`.
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
const browser = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', args: ['--use-angle=metal', '--hide-scrollbars'] });
for (const [w, h, out, mobile] of [[1600, 1000, 'installation-poster', false], [780, 1688, 'installation-poster-mobile', true]]) {
  const page = await browser.newPage();
  await page.setViewport({ width: mobile ? 390 : w, height: mobile ? 844 : h, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.addStyleTag({ content: '.hero-inner,.hero-rail,.hero-progress,.hero-scrim,.topbar,.dock-wrap,.grain,.pgi-poster{display:none!important}' });
  await new Promise((r) => setTimeout(r, 5000));
  await sharp(await page.screenshot()).resize(w, h).webp({ quality: 82 }).toFile(`public/images/hero/${out}.webp`);
  console.log(out);
  await page.close();
}
await browser.close();
