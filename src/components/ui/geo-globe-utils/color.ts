import * as React from "react";

import type { RGB } from "./math";

let probe: CanvasRenderingContext2D | null = null;

/** Any CSS colour the browser understands, as an RGB triple (alpha ignored). */
export function parseColor(value: string): RGB | null {
  const text = value.trim();
  if (!text) return null;
  if (!probe) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!probe) return null;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = text;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/**
 * Reads the CSS custom properties `--<token>` from the element as RGB, and again whenever the theme might have
 * changed (a class or style change on <html>, or the colour scheme). Missing tokens fall back to mid-grey.
 */
export function usePalette(
  elementRef: React.RefObject<HTMLElement | null>,
  tokens: readonly string[],
  onChange: () => void,
): { readonly current: Record<string, RGB> | null } {
  const paletteRef = React.useRef<Record<string, RGB> | null>(null);
  const onChangeRef = React.useRef(onChange);
  React.useEffect(() => {
    onChangeRef.current = onChange;
  });
  const key = tokens.join(",");

  React.useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const names = key.split(",");
    const read = () => {
      const style = getComputedStyle(element);
      const next: Record<string, RGB> = {};
      for (const name of names) next[name] = parseColor(style.getPropertyValue(`--${name}`)) ?? [128, 128, 128];
      const last = paletteRef.current;
      if (last && names.every((name) => last[name]?.join() === next[name].join())) return;
      paletteRef.current = next;
      onChangeRef.current();
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const scheme = window.matchMedia?.("(prefers-color-scheme: dark)");
    scheme?.addEventListener?.("change", read);
    return () => {
      observer.disconnect();
      scheme?.removeEventListener?.("change", read);
    };
  }, [elementRef, key]);

  return paletteRef;
}
