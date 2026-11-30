"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

import { prefersReducedMotion } from "./motion";

/** Text that rolls up into place whenever it changes (a counter, say). */
export function RollText({ text, className }: { text: string; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const previous = React.useRef(text);
  React.useEffect(() => {
    if (previous.current === text) return;
    previous.current = text;
    const element = ref.current;
    if (!element || prefersReducedMotion() || typeof element.animate !== "function") return;
    const animation = element.animate(
      [
        { transform: "translateY(60%)", opacity: 0, filter: "blur(2px)" },
        { transform: "none", opacity: 1, filter: "blur(0)" },
      ],
      { duration: 280, easing: "cubic-bezier(.2,.8,.2,1)" },
    );
    return () => animation.cancel();
  }, [text]);
  return (
    <span ref={ref} className={cn("inline-block tabular-nums", className)}>
      {text}
    </span>
  );
}
