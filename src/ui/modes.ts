import { itemsOf, type Mode } from '../game/store.ts';
import type { Words } from '../i18n/words.ts';

export const MODES: Mode[] = ['find', 'reactions', 'synthesis'];

export interface Progress {
  found: Record<string, string[]>;
  reacted: Record<string, number>;
  made: Record<string, number>;
}

/** How far the player is in a mode, in words. */
export function progressOf(mode: Mode, { found, reacted, made }: Progress, t: Words): string {
  if (mode === 'synthesis') {
    const all = itemsOf('synthesis');
    const whole = all.filter(({ id, steps }) => (made[id] ?? 0) >= steps.length).length;
    return t.progress.synthesis(whole, all.length);
  }
  if (mode === 'reactions') {
    const all = itemsOf('reactions');
    return t.progress.reactions(all.filter(({ id }) => reacted[id] !== undefined).length, all.length);
  }
  const all = itemsOf('find');
  const count = all.reduce((sum, { id }) => sum + (found[id]?.length ?? 0), 0);
  return t.progress.find(count, all.reduce((sum, { forms }) => sum + forms.length, 0));
}
