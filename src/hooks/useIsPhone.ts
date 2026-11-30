import { useSyncExternalStore } from 'react';

/**
 * Phones get their own layouts (see components/mobile). One breakpoint for the whole
 * site, matching the CSS `@media (max-width: 719px)` blocks and the scene's low tier.
 */
export const PHONE_QUERY = '(max-width: 719px)';

const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const read = () => window.matchMedia(PHONE_QUERY).matches;

/** True on phone-width viewports. Read synchronously, so the first render already picks the right layout. */
export function useIsPhone() {
  return useSyncExternalStore(subscribe, read, () => false);
}
