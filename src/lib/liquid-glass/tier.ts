/**
 * How much liquid glass this device gets.
 *   full   Chromium with a fine pointer: WebGL lighting + backdrop refraction (SVG
 *          displacement inside backdrop-filter only renders in Chromium)
 *   lite   other desktop browsers: WebGL lighting, no refraction
 *   touch  phones and tablets: only the small fixed nav surfaces get WebGL (refracting
 *          on Chromium), rendered on demand (tap, indicator moves); cards keep the CSS
 *          glass, which on touch already drops its backdrop blur to keep scrolling on
 *          the compositor
 *   off    no WebGL, software GL, reduced transparency or more contrast, data saver,
 *          low-end hardware: the CSS glass alone
 * `?glass=off|lite|touch` forces a tier for QA.
 */
export type Tier = 'full' | 'lite' | 'touch' | 'off';

type Nav = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
  userAgentData?: { brands?: { brand: string }[] };
};

export function detectTier(): Tier {
  const forced = new URLSearchParams(window.location.search).get('glass');
  if (forced === 'off' || forced === 'lite' || forced === 'touch') return forced;
  const nav = navigator as Nav;
  if (window.matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)').matches) return 'off';
  if (nav.connection?.saveData) return 'off';
  if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return 'off';
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return 'touch';
  return isChromium() ? 'full' : 'lite';
}

/** SVG filters inside backdrop-filter (the refraction) only render in Chromium. */
export function isChromium(): boolean {
  return (navigator as Nav).userAgentData?.brands?.some((b) => b.brand === 'Chromium') ?? false;
}
