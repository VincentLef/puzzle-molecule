import type { Formula } from '../chem/molecule.ts';

export interface FormText {
  name: string;
  /**
   * Shown when the player finds the form: what it does or is used for, in one
   * or two short sentences. If it is unstable or has no real use, say that.
   */
  about: string;
}

/**
 * What a person writes for a level. `npm run levels` works out every form and
 * writes levels.json. It stops if a form has no name or explanation here, and prints its code.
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
  /** Every form, by structure code. */
  forms: Record<string, FormText>;
}

export const definitions: LevelDefinition[] = [
  {
    id: 'h2o',
    formula: { H: 2, O: 1 },
    hydrogens: 'manual',
    forms: {
      'OH2|': {
        name: 'Water',
        about: 'Every living thing needs it. We drink it, wash with it and grow food with it.',
      },
    },
  },
  {
    id: 'c2h6o',
    formula: { C: 2, H: 6, O: 1 },
    hydrogens: 'manual',
    forms: {
      'CH2.CH3.OH|0-1,0-2': {
        name: 'Ethanol',
        about: 'The alcohol in beer and wine. It is also used in hand sanitiser and as a fuel.',
      },
      'CH3.CH3.O|0-2,1-2': {
        name: 'Dimethyl ether',
        about: 'A gas that pushes the spray out of some aerosol cans. It can also replace diesel fuel.',
      },
    },
  },
  {
    id: 'c4h10',
    formula: { C: 4, H: 10 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.CH3.CH3|0-1,0-2,1-3': {
        name: 'Butane',
        about: 'The fuel in most pocket lighters and many camping stoves.',
      },
      'CH.CH3.CH3.CH3|0-1,0-2,0-3': {
        name: 'Isobutane',
        about: 'The cooling gas inside many fridges. It is also used in camping stoves and spray cans.',
      },
    },
  },
  {
    id: 'c3h6',
    formula: { C: 3, H: 6 },
    hydrogens: 'auto',
    forms: {
      'CH.CH2.CH3|0=1,0-2': {
        name: 'Propene',
        about: 'The building block of polypropylene, the plastic in food tubs, bottle caps and ropes.',
      },
      'CH2.CH2.CH2|0-1,0-2,1-2': {
        name: 'Cyclopropane',
        about: 'Once used to put patients to sleep for surgery. It was dropped because it can explode.',
      },
    },
  },
];
