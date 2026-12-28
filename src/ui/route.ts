import { useMemo, useSyncExternalStore } from 'react';
import { itemsOf, type Mode } from '../game/store.ts';

/**
 * The screen is in the address, after the #, so the back button and reloading work:
 * nothing (or #menu) for the menu, #find for the levels of a mode, #find-h2o for one level.
 * The tutorial is #find-tutorial, the first level of its mode.
 */
export type Route =
  | { screen: 'menu' }
  | { screen: 'tutorial' }
  | { screen: 'levels'; mode: Mode }
  | { screen: 'play'; mode: Mode; id: string };

export const linkTo = (mode: Mode, id?: string) => (id ? `#${mode}-${id}` : `#${mode}`);

export const TUTORIAL = '#find-tutorial';

export function parseRoute(hash: string): Route {
  if (hash === TUTORIAL) return { screen: 'tutorial' };
  const [, mode, id] = /^#(find|reactions|synthesis)(?:-(.+))?$/.exec(hash) ?? [];
  if (!mode) return { screen: 'menu' };
  const known = itemsOf(mode as Mode).some((item) => item.id === id);
  return known
    ? { screen: 'play', mode: mode as Mode, id: id! }
    : { screen: 'levels', mode: mode as Mode };
}

const subscribe = (onChange: () => void) => {
  addEventListener('hashchange', onChange);
  return () => removeEventListener('hashchange', onChange);
};

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  return useMemo(() => parseRoute(hash), [hash]);
}

/** Goes to the next level in place of this one, so that "back" still leads to the list. */
export const replaceWith = (link: string) => location.replace(link);
