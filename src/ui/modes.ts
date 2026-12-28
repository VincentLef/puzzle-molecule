import { itemsOf, type Mode } from '../game/store.ts';

export const MODES: { mode: Mode; name: string; about: string }[] = [
  { mode: 'find', name: 'Find them all', about: 'Build every form of a formula.' },
  { mode: 'mystery', name: 'Mystery', about: 'Work out which molecule I am from my clues.' },
  { mode: 'reactions', name: 'Reactions', about: 'Cut and join bonds to turn molecules into others.' },
];

/** How far the player is in a mode, in words. Mysteries can be played again and again, so they keep no score. */
export function progressOf(
  mode: Mode,
  found: Record<string, string[]>,
  reacted: Record<string, number>,
): string | null {
  if (mode === 'mystery') return null;
  if (mode === 'reactions') {
    const all = itemsOf('reactions');
    return `${all.filter(({ id }) => reacted[id] !== undefined).length} of ${all.length} done`;
  }
  const all = itemsOf('find');
  const count = all.reduce((sum, { id }) => sum + (found[id]?.length ?? 0), 0);
  return `${count} of ${all.reduce((sum, { forms }) => sum + forms.length, 0)} forms found`;
}
