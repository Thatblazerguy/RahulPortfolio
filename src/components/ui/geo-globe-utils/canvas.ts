import * as React from "react";

/** A canvas sized to its CSS box, with the context scaled so drawing is in CSS pixels. */
export interface CanvasSurface {
  readonly context: CanvasRenderingContext2D;
  /** CSS pixels. */
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
}

/** Keeps a canvas's backing store matched to its size and the device pixel ratio (capped at `maxDpr`). */
export function useCanvas(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  onResize: (surface: CanvasSurface) => void,
  options: { maxDpr?: number } = {},
): { readonly current: CanvasSurface | null } {
  const surfaceRef = React.useRef<CanvasSurface | null>(null);
  const onResizeRef = React.useRef(onResize);
  React.useEffect(() => {
    onResizeRef.current = onResize;
  });
  const maxDpr = options.maxDpr ?? 2;

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const measure = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);
      const last = surfaceRef.current;
      if (last && last.width === width && last.height === height && last.dpr === dpr) return;
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const surface = { context, width, height, dpr };
      surfaceRef.current = surface;
      onResizeRef.current(surface);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    // a moved window can change the pixel ratio without a resize
    const query = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    query?.addEventListener?.("change", measure);
    return () => {
      observer.disconnect();
      query?.removeEventListener?.("change", measure);
    };
  }, [canvasRef, maxDpr]);

  return surfaceRef;
}
