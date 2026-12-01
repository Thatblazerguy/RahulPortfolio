import { GlassGL } from './renderer';
import { detectTier, isChromium, type Tier } from './tier';

/* ── Liquid glass ──────────────────────────────────────────────────────────
   Built on the reference liquid-glass shader (see shaders.ts for the port and credit).
   Every `.glass` card and every `[data-lg="nav"]` surface gains:
     · refraction (Chromium): the element's CSS frost is replaced by an SVG filter that
       bends the real backdrop through the reference's lens, rendered by WebGL as a
       displacement map. Cards are clear all over with a light white tint; the nav
       keeps a light frost behind its icons. The map slides toward the pointer and the
       bend swells on hover/press.
     · a light layer: a <canvas> under the element's content, drawn by one shared WebGL
       context (renderer.ts) with the reference's lighting (top-lit body, rim ring,
       lower rim band), plus the glass tint when the glass owns its fill, a pointer
       reflection, press ripples and the nav indicator's halo.
   Where refraction can't run (Safari, Firefox; any surface under a filtered ancestor,
   whose backdrop would be empty) the CSS frosted glass stays, with the light layer on
   top. Without WebGL the CSS glass is all there is.
   Nothing renders unless something changed: a frame runs only while the light, hover,
   a ripple or a nav indicator is moving, and only for surfaces in view.
   Element options (data attributes): data-lg="card" (a glass surface that isn't
   `.glass`, e.g. the stack console pane) | "nav" | "off", data-lg-tone="accent",
   data-lg-lens="<selector of the active indicator inside the surface>". */

const CARD = '.glass:not(.pw-card--sizer):not([data-lg="off"]), [data-lg="card"]';
const NAV = '[data-lg="nav"]';
const DEFAULT_LIGHT: [number, number] = [-0.42, -0.8];
const SVG_NS = 'http://www.w3.org/2000/svg';
const RIPPLE_MS = 650;
/** CSS px² beyond which a surface counts as large (see moveLens, measure) */
const LARGE_AREA = 600_000;
/** device pixels a light layer may use; it's soft light, so big panes go below 2× */
const LAYER_BUDGET = 2_000_000;

type Kind = 'card' | 'nav';

interface Filter {
  id: string;
  node: SVGFilterElement;
  img: SVGFEImageElement;
  disp: SVGFEDisplacementMapElement;
  key: string;
  /** what's currently written to the filter: map offset, scale */
  ox: number;
  oy: number;
  scale: number;
}

interface Item {
  el: HTMLElement;
  kind: Kind;
  tone: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** padding box (where the canvas sits) and border box (where the backdrop is), CSS px */
  w: number;
  h: number;
  ow: number;
  oh: number;
  bl: number;
  bt: number;
  radius: number;
  outerRadius: number;
  dpr: number;
  glassy: boolean;
  /** very large surface: its light layer stays still (redrawn on resize and press only) */
  still: boolean;
  visible: boolean;
  light: [number, number];
  lightT: [number, number];
  hover: number;
  hoverT: number;
  ptr: [number, number];
  ripple: { x: number; y: number; t0: number } | null;
  lens: HTMLElement | null;
  lensVals: [number, number, number, number];
  lensA: number;
  lensRuns: number;
  lensUntil: number;
  lensDirty: boolean;
  baseBackdrop: string;
  /** this surface bends its backdrop (decided once, at registration) */
  refract: boolean;
  filter: Filter | null;
  /** strongest bend and how far the map may slide, px */
  bend: number;
  slide: number;
  mapTimer: number;
  ownPosition: boolean;
  dirty: boolean;
  off: () => void;
}

let gl: GlassGL | null = null;
let shared: GlassGL | null = null; // one context for the page's lifetime
let tier: Tier = 'off';
const items = new Map<HTMLElement, Item>();
const visible = new Set<Item>();
const pointer = { x: 0, y: 0, has: false };
let pointerDirty = false;
let reduced = false;
let tracking = true;
let slowFrames = 0;
let raf = 0;
let last = 0;
let uid = 0;
let svg: SVGSVGElement | null = null;
let io: IntersectionObserver | null = null;
let ro: ResizeObserver | null = null;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function kick() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
}

/* ── Light ─────────────────────────────────────────────────────────────── */

/** Where the light comes from for this surface, given the pointer. */
function aim(it: Item, r: DOMRect) {
  if (!pointer.has || reduced || !tracking || it.still) {
    it.lightT = [...DEFAULT_LIGHT];
    it.hoverT = 0;
    return;
  }
  let vx = (pointer.x - (r.left + r.width / 2)) / (r.width / 2 || 1);
  let vy = (pointer.y - (r.top + r.height / 2)) / (r.height / 2 || 1);
  const len = Math.hypot(vx, vy);
  if (len > 1) {
    vx /= len;
    vy /= len;
  }
  const out = Math.hypot(Math.max(r.left - pointer.x, 0, pointer.x - r.right), Math.max(r.top - pointer.y, 0, pointer.y - r.bottom));
  // the small fixed nav always leans toward the pointer; a card only notices it nearby
  const k = it.kind === 'nav' ? 0.75 : 1 - smooth(out / 320);
  it.lightT = [mix(DEFAULT_LIGHT[0], vx, k), mix(DEFAULT_LIGHT[1], vy, k)];
  it.hoverT = out === 0 ? 1 : 0;
  it.ptr = [pointer.x - r.left - it.bl, pointer.y - r.top - it.bt];
}

function readLens(it: Item) {
  const lens = it.lens!;
  const shape = (lens.firstElementChild as HTMLElement | null) ?? lens;
  const er = it.el.getBoundingClientRect();
  const lr = shape.getBoundingClientRect();
  it.lensVals = [lr.left + lr.width / 2 - er.left - it.bl, lr.top + lr.height / 2 - er.top - it.bt, lr.width / 2, lr.height / 2];
  it.lensA = lr.width > 0 ? parseFloat(getComputedStyle(lens).opacity) || 0 : 0;
}

function draw(it: Item, now: number) {
  if (!gl || it.w < 2 || it.h < 2) return;
  if (!it.canvas.isConnected) it.el.appendChild(it.canvas); // a re-render may have dropped it
  let ripple: [number, number, number, number] = [0, 0, 0, 0];
  if (it.ripple) {
    const age = Math.min(1, (now - it.ripple.t0) / RIPPLE_MS);
    const reach = Math.max(it.w, it.h) * (it.kind === 'nav' ? 0.9 : 0.6);
    ripple = [it.ripple.x, it.ripple.y, (1 - (1 - age) ** 3) * reach, 0.17 * (1 - age) ** 2];
  }
  gl.drawSurface(it.ctx, {
    w: it.w,
    h: it.h,
    dpr: it.dpr,
    radius: it.radius,
    light: it.light,
    pointer: it.ptr,
    hover: it.hover,
    ripple,
    lens: it.lens ? it.lensVals : [0, 0, 0, 0],
    lensA: it.lens ? it.lensA : 0,
    tone: it.tone,
    // cards: fully clear glass with only a light white tint; the nav keeps a denser
    // one so its icons hold up over whatever scrolls beneath
    tint: it.filter?.key ? (it.kind === 'nav' ? 0.4 : 0.16) : 0,
    gain: 1 + 0.3 * it.hover,
  });
}

/** The reference lens follows the mouse; here the bend slides a few px toward the
 *  pointer while it's over the glass and swells a little on hover and press. */
function moveLens(it: Item, now: number) {
  const f = it.filter;
  if (!f?.key) return;
  let ox = 0;
  let oy = 0;
  let swell = 1;
  if (!reduced) {
    const press = it.ripple ? (1 - Math.min(1, (now - it.ripple.t0) / RIPPLE_MS)) ** 2 : 0;
    // every change re-filters the whole backdrop, so a very large pane (the stack
    // console) keeps its lens still while hovered and only swells on press
    const large = it.still;
    if (!large) {
      const kx = it.w ? Math.max(-1, Math.min(1, (it.ptr[0] / it.w) * 2 - 1)) : 0;
      const ky = it.h ? Math.max(-1, Math.min(1, (it.ptr[1] / it.h) * 2 - 1)) : 0;
      ox = kx * it.hover * it.slide;
      oy = ky * it.hover * it.slide;
    }
    swell = 1 + (large ? 0 : 0.12 * it.hover) + 0.3 * press;
  }
  const scale = it.bend * 2 * swell;
  if (Math.abs(ox - f.ox) < 0.2 && Math.abs(oy - f.oy) < 0.2 && Math.abs(scale - f.scale) < 0.1) return;
  f.ox = ox;
  f.oy = oy;
  f.scale = scale;
  const pad = it.slide + 2;
  f.img.setAttribute('x', (ox - pad).toFixed(2));
  f.img.setAttribute('y', (oy - pad).toFixed(2));
  f.disp.setAttribute('scale', scale.toFixed(2));
}

function frame(now: number) {
  raf = 0;
  if (!gl) return;
  if (gl.lost) {
    stop();
    return;
  }
  const dt = last ? Math.min(0.064, (now - last) / 1000) : 1 / 60;
  last = now;
  // If the page is struggling while the glass animates, stop following the pointer;
  // the surfaces keep their resting light.
  if (dt > 0.04) {
    if (++slowFrames > 30 && tracking) {
      tracking = false;
      pointerDirty = true;
    }
  } else slowFrames = Math.max(0, slowFrames - 1);

  if (pointerDirty) {
    pointerDirty = false;
    for (const it of visible) aim(it, it.el.getBoundingClientRect());
  }
  const aL = 1 - Math.exp(-dt / 0.11);
  const aH = 1 - Math.exp(-dt / 0.16);
  let again = false;
  for (const it of visible) {
    if (!it.glassy) continue;
    let changed = it.dirty;
    it.dirty = false;
    const dx = it.lightT[0] - it.light[0];
    const dy = it.lightT[1] - it.light[1];
    if (Math.abs(dx) + Math.abs(dy) > 0.002) {
      it.light = [it.light[0] + dx * aL, it.light[1] + dy * aL];
      changed = again = true;
    } else if (dx || dy) {
      it.light = [...it.lightT];
      changed = true;
    }
    const dh = it.hoverT - it.hover;
    if (Math.abs(dh) > 0.004) {
      it.hover += dh * aH;
      changed = again = true;
    } else if (dh) {
      it.hover = it.hoverT;
      changed = true;
    }
    if (it.ripple) {
      if (now - it.ripple.t0 >= RIPPLE_MS) it.ripple = null;
      else again = true;
      changed = true;
    }
    if (it.lens) {
      const moving = it.lensRuns > 0 || now < it.lensUntil;
      if (moving || it.lensDirty) {
        it.lensDirty = false;
        readLens(it);
        changed = true;
        if (moving) again = true;
      }
    }
    if (changed) {
      draw(it, now);
      if (it.refract) moveLens(it, now);
    }
  }
  if (again) kick();
  else last = 0;
}

/* ── Size, refraction ──────────────────────────────────────────────────── */

function parseRadius(v: string, w: number, h: number) {
  const first = v.split(' ')[0] ?? '0';
  const n = parseFloat(first) || 0;
  return first.endsWith('%') ? (n / 100) * Math.min(w, h) : n;
}

function measure(it: Item, bw?: number, bh?: number) {
  const cs = getComputedStyle(it.el);
  const bl = parseFloat(cs.borderLeftWidth) || 0;
  const br = parseFloat(cs.borderRightWidth) || 0;
  const bt = parseFloat(cs.borderTopWidth) || 0;
  const bb = parseFloat(cs.borderBottomWidth) || 0;
  const ow = bw ?? it.el.offsetWidth;
  const oh = bh ?? it.el.offsetHeight;
  const w = Math.max(0, ow - bl - br);
  const h = Math.max(0, oh - bt - bb);
  const outer = Math.min(parseRadius(cs.borderTopLeftRadius, ow, oh), ow / 2, oh / 2);
  // phone layouts strip some cards of their glass; then there's nothing to light
  it.glassy = cs.display !== 'none' && (cs.backgroundImage !== 'none' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)');
  it.canvas.style.display = it.glassy ? 'block' : 'none';
  Object.assign(it, { ow, oh, w, h, bl, bt, outerRadius: outer, radius: Math.max(0, outer - Math.max(bl, bt)) });
  // redrawing a pane this size on every pointer frame costs frames; it keeps a still
  // light (and any pointer sheen of its own, which moves on the compositor)
  it.still = ow * oh > LARGE_AREA;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (w * h * dpr * dpr > LAYER_BUDGET) dpr = Math.max(1, Math.sqrt(LAYER_BUDGET / (w * h)));
  const longest = Math.max(w, h);
  if (longest * dpr > 2400) dpr = 2400 / longest;
  it.dpr = dpr;
  const dw = Math.max(1, Math.round(w * dpr));
  const dh = Math.max(1, Math.round(h * dpr));
  if (it.canvas.width !== dw || it.canvas.height !== dh) {
    it.canvas.width = dw;
    it.canvas.height = dh;
  }
  it.canvas.style.width = `${w}px`;
  it.canvas.style.height = `${h}px`;
  it.dirty = true;
  if (it.lens) it.lensDirty = true;
  if (it.refract) {
    clearTimeout(it.mapTimer);
    it.mapTimer = window.setTimeout(() => buildMap(it), it.filter ? 160 : 0);
  }
  kick();
}

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
}

/**
 * The refraction filter. Its graph mirrors the reference shader's sampling:
 *   map      the WebGL lens map (R/G offset, B frost mask), padded so it can slide
 *   lens     the backdrop displaced through it (the reference's `lens` lookup)
 *   clear    lightly softened, like the reference's 9×9 tap average (σ ≈ 1.2px)
 *   frost    (nav only) the element's original CSS blur, kept behind the icons
 *   out      frost inside the mask + clear outside it, then the original saturation
 * Cards are clear all over: lens → clear → saturation, with no frost pass at all.
 */
function buildMap(it: Item) {
  if (!gl || !svg || !it.glassy || it.ow < 8 || it.oh < 8 || !items.has(it.el)) return;
  const ow = Math.round(it.ow);
  const oh = Math.round(it.oh);
  const key = `${ow}x${oh}r${it.outerRadius.toFixed(1)}`;
  if (it.filter?.key === key) return;
  const pad = it.slide + 2;
  const frosted = it.kind === 'nav';
  // frost -1: the mask is empty, nothing frosted
  const url = gl.makeMap({ w: ow, h: oh, radius: it.outerRadius, pad, max: it.bend, frost: frosted ? 0.1 : -1 });
  if (!url) return;
  // the small nav frosts lightly, so what passes under it still shows through its lens
  const cssBlur = parseFloat(/blur\(([\d.]+)px\)/.exec(it.baseBackdrop)?.[1] ?? '0');
  const blur = frosted ? Math.min(cssBlur, 4) : 0;
  const satM = /saturate\(([\d.]+)(%?)\)/.exec(it.baseBackdrop);
  const satV = satM ? parseFloat(satM[1]) / (satM[2] ? 100 : 1) : 1;
  if (!it.filter) {
    const id = `lg-refract-${++uid}`;
    const node = svgEl('filter', { id, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    const img = svgEl('feImage', { preserveAspectRatio: 'none', result: 'map' });
    const disp = svgEl('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', result: 'lens' });
    node.append(img, disp);
    if (frosted) {
      node.append(
        svgEl('feGaussianBlur', { in: 'lens', stdDeviation: 1.2, result: 'clear' }),
        svgEl('feGaussianBlur', { in: 'lens', stdDeviation: blur, result: 'frost' }),
        svgEl('feColorMatrix', { in: 'map', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 1 0 0', result: 'mask' }),
        svgEl('feComposite', { in: 'frost', in2: 'mask', operator: 'in', result: 'frosted' }),
        svgEl('feComposite', { in: 'clear', in2: 'mask', operator: 'out', result: 'rim' }),
        svgEl('feComposite', { in: 'frosted', in2: 'rim', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0, result: 'glass' }),
      );
    } else {
      // just enough softening to keep the bent rim from aliasing
      node.append(svgEl('feGaussianBlur', { in: 'lens', stdDeviation: 0.6, result: 'glass' }));
    }
    node.append(
      svgEl('feColorMatrix', { in: 'glass', type: 'saturate', values: satV }),
    );
    svg.append(node);
    it.filter = { id, node, img, disp, key: '', ox: NaN, oy: NaN, scale: NaN };
  }
  const f = it.filter;
  // the region reaches past the element so blurs near the edge read real backdrop
  const m = blur * 2 + pad;
  f.node.setAttribute('x', String(-m));
  f.node.setAttribute('y', String(-m));
  f.node.setAttribute('width', String(ow + 2 * m));
  f.node.setAttribute('height', String(oh + 2 * m));
  f.img.setAttribute('width', String(ow + 2 * pad));
  f.img.setAttribute('height', String(oh + 2 * pad));
  f.img.setAttribute('href', url);
  const first = !f.key;
  f.key = key;
  f.ox = f.oy = f.scale = NaN; // force moveLens to write
  moveLens(it, performance.now());
  if (first) {
    it.el.style.backdropFilter = `url(#${f.id})`;
    it.el.classList.add('lg-refract');
  }
  it.dirty = true;
  kick();
}

/* ── Registry ──────────────────────────────────────────────────────────── */

function register(el: HTMLElement) {
  if (!gl || items.has(el)) return;
  const kind: Kind = el.dataset.lg === 'nav' ? 'nav' : 'card';
  if (kind === 'card' && tier === 'touch') return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = 'lg-layer';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    zIndex: '-1',
    margin: '0',
    pointerEvents: 'none',
  });

  const cs = getComputedStyle(el);
  const ownPosition = cs.position === 'static';
  if (ownPosition) el.style.position = 'relative';
  const bd = cs.backdropFilter || (cs as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter || 'none';
  const lensSel = el.dataset.lgLens;
  const base = bd === 'none' ? '' : bd;
  // a filtered ancestor is a backdrop root: inside it there's nothing behind to bend
  let isolated = false;
  for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    if (getComputedStyle(a).filter !== 'none') {
      isolated = true;
      break;
    }
  }
  // cards with a fine pointer; nav surfaces that are see-through by design (the opaque
  // accent circle has a fill, not a backdrop)
  const refract =
    !isolated && isChromium() && (kind === 'card' ? tier === 'full' : !!base && (tier === 'full' || tier === 'touch'));

  const it: Item = {
    el,
    kind,
    tone: el.dataset.lgTone === 'accent' ? 1 : 0,
    canvas,
    ctx,
    w: 0,
    h: 0,
    ow: 0,
    oh: 0,
    bl: 0,
    bt: 0,
    radius: 0,
    outerRadius: 0,
    dpr: 1,
    glassy: true,
    still: false,
    visible: false,
    light: [...DEFAULT_LIGHT],
    lightT: [...DEFAULT_LIGHT],
    hover: 0,
    hoverT: 0,
    ptr: [0, 0],
    ripple: null,
    lens: lensSel ? el.querySelector<HTMLElement>(lensSel) : null,
    lensVals: [0, 0, 0, 0],
    lensA: 0,
    lensRuns: 0,
    lensUntil: 0,
    lensDirty: true,
    baseBackdrop: base,
    refract,
    filter: null,
    bend: kind === 'nav' ? 9 : 22,
    slide: kind === 'nav' ? 3 : 6,
    mapTimer: 0,
    ownPosition,
    dirty: true,
    off: () => {},
  };
  items.set(el, it);
  el.classList.add('lg-on');
  el.appendChild(canvas);

  const local = (e: PointerEvent): [number, number] => {
    const r = el.getBoundingClientRect();
    return [e.clientX - r.left - it.bl, e.clientY - r.top - it.bt];
  };
  const down = (e: PointerEvent) => {
    const [x, y] = local(e);
    if (!reduced) it.ripple = { x, y, t0: performance.now() };
    if (e.pointerType !== 'mouse') {
      // touch has no hover: the light comes from the finger while it's down
      it.ptr = [x, y];
      it.hoverT = 1;
      if (!reduced) it.lightT = [(x / it.w) * 2 - 1, (y / it.h) * 2 - 1];
    }
    it.dirty = true;
    kick();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    it.lightT = [...DEFAULT_LIGHT];
    it.hoverT = 0;
    kick();
  };
  el.addEventListener('pointerdown', down, { passive: true });
  el.addEventListener('pointerup', up, { passive: true });
  el.addEventListener('pointercancel', up, { passive: true });

  let lensMo: MutationObserver | null = null;
  const lens = it.lens;
  const run = (e: TransitionEvent) => {
    if (e.propertyName !== 'transform' && e.propertyName !== 'opacity') return;
    it.lensRuns++;
    it.lensUntil = performance.now() + 1400; // safety net if an end event never comes
    kick();
  };
  const end = (e: TransitionEvent) => {
    if (e.propertyName !== 'transform' && e.propertyName !== 'opacity') return;
    it.lensRuns = Math.max(0, it.lensRuns - 1);
    if (!it.lensRuns) it.lensUntil = performance.now() + 40;
    it.lensDirty = true;
    kick();
  };
  if (lens) {
    lens.addEventListener('transitionrun', run);
    lens.addEventListener('transitionend', end);
    lens.addEventListener('transitioncancel', end);
    // moves without a transition (reduced motion, first layout) still need a redraw
    lensMo = new MutationObserver(() => {
      it.lensDirty = true;
      kick();
    });
    lensMo.observe(lens, { attributes: true, subtree: true, attributeFilter: ['style', 'data-hidden', 'data-on', 'data-stretch'] });
  }

  it.off = () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    if (lens) {
      lens.removeEventListener('transitionrun', run);
      lens.removeEventListener('transitionend', end);
      lens.removeEventListener('transitioncancel', end);
    }
    lensMo?.disconnect();
  };

  measure(it);
  io?.observe(el);
  ro?.observe(el, { box: 'border-box' });
}

function unregister(it: Item) {
  it.off();
  clearTimeout(it.mapTimer);
  io?.unobserve(it.el);
  ro?.unobserve(it.el);
  it.canvas.remove();
  it.el.classList.remove('lg-on');
  if (it.ownPosition) it.el.style.position = '';
  if (it.filter) {
    it.filter.node.remove();
    it.el.style.backdropFilter = '';
    it.el.classList.remove('lg-refract');
  }
  items.delete(it.el);
  visible.delete(it);
}

function scan(root: Element) {
  const sel = tier === 'touch' ? NAV : `${CARD}, ${NAV}`;
  if (root instanceof HTMLElement && root.matches(sel)) register(root);
  root.querySelectorAll<HTMLElement>(sel).forEach(register);
}

let teardown: (() => void) | null = null;

function stop() {
  teardown?.();
}

/** Starts the glass layer; returns a cleanup. Safe to call twice (StrictMode). */
export function startLiquidGlass(): () => void {
  stop();
  tier = detectTier();
  if (shared?.lost) shared = null;
  gl = tier === 'off' ? null : (shared ??= GlassGL.create());
  if (!gl) tier = 'off';
  document.documentElement.dataset.lg = tier;
  (window as unknown as { __lg?: object }).__lg = { tier, count: () => items.size, visible: () => visible.size };
  if (!gl) return () => {};

  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onReduce = () => {
    reduced = reduceMq.matches;
    pointerDirty = true;
    kick();
  };
  onReduce();
  tracking = true;
  slowFrames = 0;

  svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.appendChild(svg);

  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const it = items.get(e.target as HTMLElement);
        if (!it) continue;
        it.visible = e.isIntersecting;
        if (it.visible) {
          visible.add(it);
          it.dirty = true;
          pointerDirty = true;
        } else visible.delete(it);
      }
      kick();
    },
    { rootMargin: '80px' },
  );
  ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const it = items.get(e.target as HTMLElement);
      const box = e.borderBoxSize?.[0];
      if (it) measure(it, box?.inlineSize, box?.blockSize);
    }
  });

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.has = true;
    pointerDirty = true;
    kick();
  };
  const onOut = (e: PointerEvent) => {
    if (e.relatedTarget) return;
    pointer.has = false;
    pointerDirty = true;
    kick();
  };
  const onScroll = () => {
    if (!pointer.has) return;
    pointerDirty = true;
    kick();
  };
  const onVis = () => {
    last = 0;
    if (!document.hidden) kick();
  };
  const fine = tier === 'full' || tier === 'lite';
  if (fine) {
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  document.addEventListener('visibilitychange', onVis);
  reduceMq.addEventListener('change', onReduce);

  const mo = new MutationObserver((records) => {
    let removed = false;
    for (const r of records) {
      r.addedNodes.forEach((n) => {
        if (n instanceof Element && !(n instanceof HTMLCanvasElement)) scan(n);
      });
      if (r.removedNodes.length) removed = true;
    }
    if (removed) for (const it of [...items.values()]) if (!it.el.isConnected) unregister(it);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  scan(document.body);

  teardown = () => {
    teardown = null;
    mo.disconnect();
    if (fine) {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onOut);
      window.removeEventListener('scroll', onScroll);
    }
    document.removeEventListener('visibilitychange', onVis);
    reduceMq.removeEventListener('change', onReduce);
    for (const it of [...items.values()]) unregister(it);
    io?.disconnect();
    ro?.disconnect();
    io = ro = null;
    svg?.remove();
    svg = null;
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    gl = null;
    delete document.documentElement.dataset.lg;
  };
  return stop;
}
