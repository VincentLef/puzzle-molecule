import type { Text } from '../i18n/language.ts';

/**
 * Reactions: the player cuts and bonds until the starting molecules have become
 * the goal molecules. Every hydrogen is an atom on the board. Molecules are
 * written as structure codes.
 */
export interface Reaction {
  id: string;
  name: Text;
  start: string[];
  goal: string[];
  /** Shown when it is solved: where this happens or what it is used for. */
  about: Text;
  /**
   * Other sets of molecules that also finish it. Needed for a ring, where the same
   * molecule can be drawn with its double bonds in two places.
   */
  same?: string[][];
}

const HYDROGEN = 'H.H|0-1';
const OXYGEN = 'O.O|0=1';
const WATER = 'OH2|';

export const reactions: Reaction[] = [
  {
    id: 'hcl',
    name: { en: 'Hydrogen chloride', fr: 'Chlorure d’hydrogène' },
    start: [HYDROGEN, 'Cl.Cl|0-1'],
    goal: ['ClH|', 'ClH|'],
    about: {
      en: 'Mixed with water it becomes hydrochloric acid, the acid in your stomach.',
      fr: 'Mélangé à l’eau, il devient l’acide chlorhydrique, celui de votre estomac.',
    },
  },
  {
    id: 'ethanol',
    name: { en: 'Ethanol', fr: 'Éthanol' },
    start: ['CH2.CH2|0=1', WATER],
    goal: ['CH2.CH3.OH|0-1,0-2'],
    about: {
      en: 'Factories make some alcohol this way, from ethene and hot steam. Most of it is brewed by yeast.',
      fr: 'Des usines font ainsi de l’alcool avec de l’éthène et de la vapeur. Les levures en font bien plus.',
    },
  },
  {
    id: 'peroxide',
    name: { en: 'Water and oxygen', fr: 'Eau et oxygène' },
    start: ['OH.OH|0-1', 'OH.OH|0-1'],
    goal: [WATER, WATER, OXYGEN],
    about: {
      en: 'This is the fizz when hydrogen peroxide touches a cut. The bubbles are oxygen.',
      fr: 'C’est la mousse de l’eau oxygénée sur une coupure. Les bulles sont de l’oxygène.',
    },
  },
  {
    id: 'ammonia',
    name: { en: 'Ammonia', fr: 'Ammoniac' },
    start: ['N.N|0#1', HYDROGEN, HYDROGEN, HYDROGEN],
    goal: ['NH3|', 'NH3|'],
    about: {
      en: 'It turns nitrogen from the air into fertiliser, which helps grow food for billions of people.',
      fr: 'Il change l’azote de l’air en engrais, ce qui aide à nourrir des milliards de personnes.',
    },
  },
  {
    id: 'methane',
    name: { en: 'Burning gas', fr: 'Gaz qui brûle' },
    start: ['CH4|', OXYGEN, OXYGEN],
    goal: ['C.O.O|0=1,0=2', WATER, WATER],
    about: {
      en: 'This is the flame of a gas cooker: methane and oxygen become carbon dioxide and water.',
      fr: 'C’est la flamme d’une gazinière : méthane et oxygène deviennent dioxyde de carbone et eau.',
    },
  },
];
