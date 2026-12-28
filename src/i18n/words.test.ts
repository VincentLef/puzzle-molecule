import { expect, it } from 'vitest';
import { definitions } from '../levels/definitions.ts';
import { reactions } from '../levels/reactions.ts';
import { syntheses } from '../levels/syntheses.ts';
import { moleculeText } from '../levels/molecules.ts';
import { lessons } from '../levels/tutorial.ts';
import { fr } from './fr.ts';
import { inEvery } from './language.ts';
import { words } from './words.ts';

/** Every molecule whose formula a reaction or a synthesis shows. */
const shown = [
  ...reactions.flatMap(({ start, goal }) => [...start, ...goal]),
  ...syntheses.flatMap(({ steps }) => steps.flatMap(({ add, goal }) => [...add, ...goal])),
];

const texts = [
  ...definitions.flatMap(({ forms }) => Object.values(forms)),
  ...lessons.flatMap(({ forms }) => forms),
  ...reactions,
  ...syntheses,
  ...syntheses.flatMap(({ steps }) => steps),
  ...[...new Set(shown)].map(moleculeText),
].flatMap(({ name, about }) => [name, about]);

/** Every line of the interface. Lines with blanks are filled in with digits, which pass for numbers and for names. */
function lines(part: unknown): string[] {
  if (typeof part === 'string') return [part];
  if (typeof part === 'function') return [part('2', '3', '4')];
  return Object.values(part as object).flatMap(lines);
}

it('has every text of the levels in every language', () => {
  for (const text of texts) expect(inEvery(text), text.en).toBe(true);
});

it('follows French typography: a non-breaking space before ! ? : ; %, and curly apostrophes', () => {
  for (const line of [...lines(fr), ...texts.map(({ fr }) => fr)]) {
    expect(line).not.toMatch(/[^\u00a0][!?:;%]/);
    expect(line).not.toContain("'");
  }
});

it('counts zero as singular in French', () => {
  expect(words.fr.found(0, 2)).toBe('0 trouvée sur 2');
  expect(words.fr.found(2, 3)).toBe('2 trouvées sur 3');
  expect(words.en.found(0, 2)).toBe('0 of 2 found');
});
