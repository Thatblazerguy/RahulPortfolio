import { MAP_FRAG, SURFACE_FRAG, VERT } from './shaders';

export interface SurfaceUniforms {
  /** element size in CSS px */
  w: number;
  h: number;
  dpr: number;
  radius: number;
  light: [number, number];
  pointer: [number, number];
  hover: number;
  ripple: [number, number, number, number];
  lens: [number, number, number, number];
  lensA: number;
  tone: number;
  tint: number;
  gain: number;
}

export interface MapParams {
  /** element border box, CSS px */
  w: number;
  h: number;
  radius: number;
  /** neutral margin around the shape so the map can slide with the pointer */
  pad: number;
  /** strongest bend, px */
  max: number;
  frost: number;
}

type Program = { prog: WebGLProgram; loc: Record<string, WebGLUniformLocation | null> };

/**
 * One WebGL context for every glass surface on the page. Each surface is drawn into the
 * corner of this offscreen canvas and copied into the element's own 2D canvas, so the
 * page holds a single GL context no matter how many cards are enhanced, and each layer
 * scrolls with its element natively (no overlay to keep in sync).
 */
export class GlassGL {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private surface: Program;
  private map: Program;
  private scratch = document.createElement('canvas');
  lost = false;

  static create(): GlassGL | null {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      const gl = canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'low-power',
        // a software rasteriser would make this slower than the CSS it decorates
        failIfMajorPerformanceCaveat: true,
      });
      if (!gl) return null;
      return new GlassGL(canvas, gl);
    } catch {
      return null;
    }
  }

  private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.canvas = canvas;
    this.gl = gl;
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.surface = this.link(SURFACE_FRAG, ['uSize', 'uRadius', 'uPx', 'uLight', 'uPointer', 'uHover', 'uRipple', 'uLens', 'uLensA', 'uTone', 'uTint', 'uGain']);
    this.map = this.link(MAP_FRAG, ['uSize', 'uRadius', 'uPad', 'uMax', 'uFrost']);
    gl.disable(gl.BLEND);
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
    });
  }

  private link(frag: string, names: string[]): Program {
    const gl = this.gl;
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader');
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
    gl.bindAttribLocation(prog, 0, 'aPos');
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
    const loc: Program['loc'] = {};
    for (const n of names) loc[n] = gl.getUniformLocation(prog, n);
    return { prog, loc };
  }

  /** Grow-only, in coarse steps, so resizing cards doesn't reallocate every frame. */
  private ensure(w: number, h: number) {
    const c = this.canvas;
    if (c.width >= w && c.height >= h) return;
    c.width = Math.max(c.width, Math.ceil(w / 256) * 256);
    c.height = Math.max(c.height, Math.ceil(h / 256) * 256);
  }

  /** Draws into the top-left w×h device pixels of the shared canvas. */
  private begin(p: Program, dw: number, dh: number, w: number, h: number, radius: number) {
    const gl = this.gl;
    this.ensure(dw, dh);
    gl.viewport(0, this.canvas.height - dh, dw, dh);
    gl.useProgram(p.prog);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(p.loc.uSize, w, h);
    gl.uniform1f(p.loc.uRadius, radius);
  }

  drawSurface(ctx: CanvasRenderingContext2D, u: SurfaceUniforms) {
    if (this.lost) return;
    const gl = this.gl;
    const dw = ctx.canvas.width;
    const dh = ctx.canvas.height;
    const p = this.surface;
    this.begin(p, dw, dh, u.w, u.h, u.radius);
    gl.uniform1f(p.loc.uPx, 1 / u.dpr);
    gl.uniform2f(p.loc.uLight, u.light[0], u.light[1]);
    gl.uniform2f(p.loc.uPointer, u.pointer[0], u.pointer[1]);
    gl.uniform1f(p.loc.uHover, u.hover);
    gl.uniform4f(p.loc.uRipple, ...u.ripple);
    gl.uniform4f(p.loc.uLens, ...u.lens);
    gl.uniform1f(p.loc.uLensA, u.lensA);
    gl.uniform1f(p.loc.uTone, u.tone);
    gl.uniform1f(p.loc.uTint, u.tint);
    gl.uniform1f(p.loc.uGain, u.gain);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // the drawing buffer is still valid within this task
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(this.canvas, 0, 0, dw, dh, 0, 0, dw, dh);
  }

  /** PNG data URL of the refraction map: (w + 2·pad) × (h + 2·pad) CSS px, one pixel each. */
  makeMap(m: MapParams): string | null {
    if (this.lost) return null;
    const gl = this.gl;
    const dw = Math.max(1, Math.round(m.w + 2 * m.pad));
    const dh = Math.max(1, Math.round(m.h + 2 * m.pad));
    const p = this.map;
    this.begin(p, dw, dh, dw, dh, m.radius);
    gl.uniform1f(p.loc.uPad, m.pad);
    gl.uniform1f(p.loc.uMax, m.max);
    gl.uniform1f(p.loc.uFrost, m.frost);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const s = this.scratch;
    s.width = dw;
    s.height = dh;
    const ctx = s.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(this.canvas, 0, 0, dw, dh, 0, 0, dw, dh);
    return s.toDataURL('image/png');
  }
}
