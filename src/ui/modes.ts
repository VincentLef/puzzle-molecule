import { itemsOf, type Mode } from '../game/store.ts';

export const MODES: { mode: Mode; name: string; about: string }[] = [
  { mode: 'find', name: 'Find them all', about: 'Build every form of a formula.' },
  { mode: 'reactions', name: 'Reactions', about: 'Cut and join bonds to turn molecules into others.' },
  {
    mode: 'synthesis',
    name: 'Synthesis',
    about: 'Build a well-known compound from basic molecules, one step at a time.',
  },
];

export interface Progress {
  found: Record<string, string[]>;
  reacted: Record<string, number>;
  made: Record<string, number>;
}

/** How far the player is in a mode, in words. */
export function progressOf(mode: Mode, { found, reacted, made }: Progress): string {
  if (mode === 'synthesis') {
    const all = itemsOf('synthesis');
    const whole = all.filter(({ id, steps }) => (made[id] ?? 0) >= steps.length).length;
    return `${whole} of ${all.length} compounds made`;
  }
  if (mode === 'reactions') {
    const all = itemsOf('reactions');
    return `${all.filter(({ id }) => reacted[id] !== undefined).length} of ${all.length} done`;
  }
  const all = itemsOf('find');
  const count = all.reduce((sum, { id }) => sum + (found[id]?.length ?? 0), 0);
  return `${count} of ${all.reduce((sum, { forms }) => sum + forms.length, 0)} forms found`;
}
