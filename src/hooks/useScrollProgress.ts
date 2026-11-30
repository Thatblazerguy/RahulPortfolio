import { useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { sceneStore, setStage } from '../lib/sceneStore';

gsap.registerPlugin(ScrollTrigger);

/**
 * Maps the landing page's sections onto the scene's narrative stage (0 → 6).
 *
 * Each element tagged `data-stage="n"` drives the transition from stage n-1 to n
 * while its top travels from the bottom of the viewport to the top.
 * The hero (`data-stage="1"` with `data-stage-mode="pin"`) drives 0 → 1 across its own height.
 * `data-stage-span="n"` makes one long section worth n stages (the project wheel).
 * `data-stage-mode="leave"` (phone hero) advances while the section scrolls out of view.
 */
export function useSceneStages(deps: unknown[] = []) {
  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { __stage: () => number }).__stage = () => +sceneStore.stage.toFixed(2);
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-stage]'));
    const progress = new Map<HTMLElement, number>();

    const commit = () => {
      let s = 0;
      progress.forEach((v) => (s += v));
      setStage(s);
    };

    const triggers = els.map((el) => {
      const pin = el.dataset.stageMode === 'pin';
      // 'leave' (phone hero): no pin; the stage advances over the first half of the section
      // scrolling away, so the objects have stepped back before the next section arrives.
      const leave = el.dataset.stageMode === 'leave';
      // data-stage-span="n": a long section worth n stages, spread from entering to its end.
      const span = Number(el.dataset.stageSpan ?? 1);
      const long = span > 1;
      progress.set(el, 0);
      const set = (p: number) => {
        progress.set(el, p * span);
        commit();
      };
      return ScrollTrigger.create({
        trigger: el,
        start: pin || leave ? 'top top' : 'top bottom',
        end: leave ? 'center top' : pin || long ? 'bottom bottom' : 'top 15%',
        onUpdate: (self) => set(self.progress),
        onRefresh: (self) => set(self.progress),
      });
    });

    // Body height changes as lazy images and fonts land, often mid-scroll on phones.
    // A refresh re-measures every trigger, so coalesce bursts into one.
    let refreshT = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(refreshT);
      refreshT = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    ro.observe(document.body);

    return () => {
      clearTimeout(refreshT);
      triggers.forEach((t) => t.kill());
      ro.disconnect();
      setStage(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Which landing section is in the middle of the viewport — drives the nav indicator. */
export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);
  return active;
}
