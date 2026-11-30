import { useMemo, type ElementType, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * Masked line reveal: each line slides up from behind its own mask.
 * Text stays in the DOM as real text for screen readers.
 */
export function RevealLines({
  lines,
  as: Tag = 'h2',
  className,
  delay = 0,
  stagger = 0.09,
  immediate = false,
  lineClassName,
}: {
  lines: ReactNode[];
  as?: ElementType;
  className?: string;
  delay?: number;
  stagger?: number;
  immediate?: boolean;
  lineClassName?: (i: number) => string | undefined;
}) {
  const reduce = useReducedMotion();
  // Observe the (unclipped) heading itself; the masked lines inherit the variant.
  // Watching the translated inner spans never fires: they are clipped by their own mask.
  const M = useMemo(() => motion.create(Tag), [Tag]);
  const anim = immediate ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, margin: '0px 0px -12% 0px' } };
  return (
    <M className={className} initial={reduce ? false : 'hide'} {...anim}>
      {lines.map((line, i) => (
        <span key={i} className="line-mask">
          <motion.span
            className={lineClassName?.(i)}
            variants={{ hide: { y: '108%' }, show: { y: '0%', transition: { duration: 1.1, ease, delay: delay + i * stagger } } }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </M>
  );
}

/** Fade + rise for blocks. */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
  as = 'div',
  immediate = false,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: 'div' | 'p' | 'li' | 'section' | 'span' | 'figure' | 'ul';
  immediate?: boolean;
}) {
  const reduce = useReducedMotion();
  const M = motion[as] as typeof motion.div;
  const anim = immediate ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, margin: '0px 0px -10% 0px' } };
  return (
    <M
      className={className}
      initial={reduce ? false : 'hide'}
      {...anim}
      variants={{ hide: { opacity: 0, y }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease, delay } } }}
    >
      {children}
    </M>
  );
}
