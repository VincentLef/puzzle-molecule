import { expect, it } from 'vitest';
import { buildLevel } from './build.ts';
import { definitions } from './definitions.ts';
import { levels } from './index.ts';

it('levels.json is up to date (run `npm run levels` if this fails)', () => {
  expect(levels).toEqual(definitions.map(buildLevel));
});

it('refuses a level with an unnamed form', () => {
  expect(() =>
    buildLevel({ id: 'x', formula: { C: 2, H: 6, O: 1 }, hydrogens: 'auto', names: {} }),
  ).toThrow('forms without a name');
});
