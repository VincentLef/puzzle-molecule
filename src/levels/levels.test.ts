import { expect, it } from 'vitest';
import { buildLevel } from './build.ts';
import { definitions, type LevelDefinition } from './definitions.ts';
import { levels } from './index.ts';

it('levels.json is up to date (run `npm run levels` if this fails)', () => {
  expect(levels).toEqual(definitions.map(buildLevel));
});

it('refuses a form without a name or an explanation', () => {
  const water = (forms: LevelDefinition['forms']) => () =>
    buildLevel({ id: 'x', formula: { H: 2, O: 1 }, hydrogens: 'auto', forms });
  expect(water({})).toThrow('without a name or explanation');
  expect(water({ 'OH2|': { name: { en: 'Water', fr: 'Eau' }, about: { en: 'We drink it.', fr: '' } } })).toThrow('without a name or explanation');
});
