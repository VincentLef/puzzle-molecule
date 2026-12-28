import type { Formula } from '../chem/molecule.ts';

/**
 * What a person writes for a level. `npm run levels` works out every form and
 * writes levels.json. It stops if a form has no name here, and prints its code.
 */
export interface LevelDefinition {
  id: string;
  formula: Formula;
  /**
   * manual: hydrogens lie loose on the board and the player bonds them.
   * auto: only the other atoms are on the board, and hydrogens fill in once
   * exactly the right number of bonds is left open.
   */
  hydrogens: 'manual' | 'auto';
  /** Name of each form, by structure code. */
  names: Record<string, string>;
}

export const definitions: LevelDefinition[] = [
  {
    id: 'h2o',
    formula: { H: 2, O: 1 },
    hydrogens: 'manual',
    names: { 'OH2|': 'Water' },
  },
  {
    id: 'c2h6o',
    formula: { C: 2, H: 6, O: 1 },
    hydrogens: 'manual',
    names: {
      'CH2.CH3.OH|0-1,0-2': 'Ethanol',
      'CH3.CH3.O|0-2,1-2': 'Dimethyl ether',
    },
  },
  {
    id: 'c4h10',
    formula: { C: 4, H: 10 },
    hydrogens: 'auto',
    names: {
      'CH2.CH2.CH3.CH3|0-1,0-2,1-3': 'Butane',
      'CH.CH3.CH3.CH3|0-1,0-2,0-3': 'Isobutane',
    },
  },
  {
    id: 'c3h6',
    formula: { C: 3, H: 6 },
    hydrogens: 'auto',
    names: {
      'CH.CH2.CH3|0=1,0-2': 'Propene',
      'CH2.CH2.CH2|0-1,0-2,1-2': 'Cyclopropane',
    },
  },
];
