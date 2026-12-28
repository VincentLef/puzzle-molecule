import { expect, it } from 'vitest';
import { levels } from '../levels/index.ts';
import { canonicalCode } from './canonical.ts';
import { fewestCuts, moleculeOf, oneBondAway, parseCode, pieces, together } from './structure.ts';

it('reads every code back into the same structure', () => {
  for (const { code } of levels.flatMap(({ forms }) => forms)) expect(canonicalCode(moleculeOf(code))).toBe(code);
  for (const code of ['H.H|0-1', 'ClH|', 'N.N|0#1']) expect(canonicalCode(moleculeOf(code))).toBe(code);
});

it('finds the forms one moved bond away, and only those', () => {
  const butane = parseCode('CH2.CH2.CH3.CH3|0-1,0-2,1-3');
  const isobutane = 'CH.CH3.CH3.CH3|0-1,0-2,0-3';
  expect(oneBondAway(butane).map(({ code }) => code)).toEqual([isobutane]);
  const [pentane, neopentane] = ['CH2.CH2.CH2.CH3.CH3|0-1,0-2,1-3,2-4', 'C.CH3.CH3.CH3.CH3|0-1,0-2,0-3,0-4'];
  const codes = oneBondAway(parseCode(pentane!)).map(({ code }) => code);
  expect(codes).toHaveLength(1);
  expect(codes).not.toContain(neopentane);
});

it('joins molecules and takes them apart again', () => {
  const codes = ['CH4|', 'O.O|0=1', 'OH2|'];
  expect(pieces(together(codes.map(moleculeOf))).map(canonicalCode)).toEqual(codes);
});

it('counts the fewest cuts', () => {
  const cuts = (start: string[], goal: string[]) =>
    fewestCuts(together(start.map(moleculeOf)), together(goal.map(moleculeOf)));
  expect(cuts(['OH2|'], ['OH2|'])).toBe(0);
  // One line of the double bond and one bond of the water.
  expect(cuts(['CH2.CH2|0=1', 'OH2|'], ['CH2.CH3.OH|0-1,0-2'])).toBe(2);
  expect(cuts(['N.N|0#1', 'H.H|0-1', 'H.H|0-1', 'H.H|0-1'], ['NH3|', 'NH3|'])).toBe(6);
});
