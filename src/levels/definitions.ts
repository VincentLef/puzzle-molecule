import type { Formula } from '../chem/molecule.ts';

export interface FormText {
  name: string;
  /**
   * Shown when the player finds the form: what it does or is used for, in one
   * or two short sentences. If it is unstable or has no real use, say that.
   */
  about: string;
  /**
   * For a form that does not last: the code of the form it turns into on the
   * board, a moment after it is found. It must be one moved bond away.
   */
  becomes?: string;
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
  {
    id: 'c2h4o',
    formula: { C: 2, H: 4, O: 1 },
    hydrogens: 'auto',
    forms: {
      'CH.CH3.O|0-1,0=2': {
        name: 'Acetaldehyde',
        about: 'Your body makes it from alcohol, and it is one cause of hangovers. Ripe fruit and coffee contain a little.',
      },
      'CH.CH2.OH|0=1,0-2': {
        name: 'Vinyl alcohol',
        about: 'It does not last on Earth. It has been found drifting in space.',
        becomes: 'CH.CH3.O|0-1,0=2',
      },
      'CH2.CH2.O|0-1,0-2,1-2': {
        name: 'Ethylene oxide',
        about: 'A gas that sterilises medical equipment. Factories also turn it into antifreeze.',
      },
    },
  },
  {
    id: 'c3h8o',
    formula: { C: 3, H: 8, O: 1 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.CH3.OH|0-1,0-2,1-3': {
        name: '1-Propanol',
        about: 'A solvent in printing inks. It is also used in some hand sanitisers.',
      },
      'CH.CH3.CH3.OH|0-1,0-2,0-3': {
        name: 'Isopropyl alcohol',
        about: 'Also called rubbing alcohol. It cleans skin, screens and electronics.',
      },
      'CH2.CH3.CH3.O|0-1,0-3,2-3': {
        name: 'Methoxyethane',
        about: 'A gas that catches fire easily. It has little everyday use.',
      },
    },
  },
  {
    id: 'c2h6o2',
    formula: { C: 2, H: 6, O: 2 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.OH.OH|0-1,0-2,1-3': {
        name: 'Ethylene glycol',
        about: 'Used in antifreeze and to make plastic drink bottles. It tastes sweet but is poisonous.',
      },
      'CH.CH3.OH.OH|0-1,0-2,0-3': {
        name: 'Acetaldehyde hydrate',
        about: 'It forms when acetaldehyde mixes with water, and falls apart when the water goes.',
      },
      'CH2.CH3.O.OH|0-2,0-3,1-2': {
        name: 'Methoxymethanol',
        about: 'It falls apart easily on Earth, but it has been found in space where stars are forming.',
      },
      'CH2.CH3.O.OH|0-1,0-2,2-3': {
        name: 'Ethyl hydroperoxide',
        about: 'Unstable, and it can explode. It has no everyday use.',
      },
      'CH3.CH3.O.O|0-2,1-3,2-3': {
        name: 'Dimethyl peroxide',
        about: 'Very unstable, and it can explode. It has no everyday use.',
      },
    },
  },
  {
    id: 'c4h10o',
    formula: { C: 4, H: 10, O: 1 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.CH2.CH3.OH|0-1,0-2,1-3,2-4': {
        name: '1-Butanol',
        about: 'A solvent for paints and varnishes. Some bacteria can make it as a fuel.',
      },
      'CH.CH2.CH3.CH3.OH|0-1,0-2,0-4,1-3': {
        name: '2-Butanol',
        about: 'Mostly turned into butanone, a solvent for paints and glues.',
      },
      'CH.CH2.CH3.CH3.OH|0-1,0-2,0-3,1-4': {
        name: 'Isobutanol',
        about: 'A solvent for paints. It can also be mixed into petrol.',
      },
      'C.CH3.CH3.CH3.OH|0-1,0-2,0-3,0-4': {
        name: 'tert-Butanol',
        about: 'A solvent. It is also used to make additives for petrol.',
      },
      'CH2.CH2.CH3.CH3.O|0-2,0-4,1-3,1-4': {
        name: 'Diethyl ether',
        about: 'Once used to put patients to sleep for surgery. It catches fire very easily.',
      },
      'CH2.CH2.CH3.CH3.O|0-1,0-2,1-4,3-4': {
        name: 'Methyl propyl ether',
        about: 'Once used to put patients to sleep, like its cousin diethyl ether.',
      },
      'CH.CH3.CH3.CH3.O|0-1,0-2,0-4,3-4': {
        name: 'Methyl isopropyl ether',
        about: 'A liquid that catches fire easily. It has little everyday use.',
      },
    },
  },
];
