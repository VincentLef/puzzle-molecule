/**
 * Reactions: the player cuts and bonds until the starting molecules have become
 * the goal molecules. Every hydrogen is an atom on the board. Molecules are
 * written as structure codes.
 */
export interface Reaction {
  id: string;
  name: string;
  start: string[];
  goal: string[];
  /** Shown when it is solved: where this happens or what it is used for. */
  about: string;
  /**
   * Other sets of molecules that also finish it. Needed for a ring, where the same
   * molecule can be drawn with its double bonds in two places.
   */
  same?: string[][];
  /**
   * The fewest cuts it can be done with. Give it only where working it out would be
   * slow, which is from about twenty atoms up. `npm test` checks the number.
   */
  cuts?: number;
}

const HYDROGEN = 'H.H|0-1';
const OXYGEN = 'O.O|0=1';
const WATER = 'OH2|';

export const reactions: Reaction[] = [
  {
    id: 'hcl',
    name: 'Hydrogen chloride',
    start: [HYDROGEN, 'Cl.Cl|0-1'],
    goal: ['ClH|', 'ClH|'],
    about: 'Mixed with water it becomes hydrochloric acid, the acid in your stomach.',
  },
  {
    id: 'ethanol',
    name: 'Ethanol',
    start: ['CH2.CH2|0=1', WATER],
    goal: ['CH2.CH3.OH|0-1,0-2'],
    about: 'Factories make alcohol this way, from ethene and hot steam.',
  },
  {
    id: 'peroxide',
    name: 'Water and oxygen',
    start: ['OH.OH|0-1', 'OH.OH|0-1'],
    goal: [WATER, WATER, OXYGEN],
    about: 'This is the fizz when hydrogen peroxide touches a cut. The bubbles are oxygen.',
  },
  {
    id: 'ammonia',
    name: 'Ammonia',
    start: ['N.N|0#1', HYDROGEN, HYDROGEN, HYDROGEN],
    goal: ['NH3|', 'NH3|'],
    about: 'It turns nitrogen from the air into fertiliser, which helps grow food for billions of people.',
  },
  {
    id: 'methane',
    name: 'Burning gas',
    start: ['CH4|', OXYGEN, OXYGEN],
    goal: ['C.O.O|0=1,0=2', WATER, WATER],
    about: 'This is the flame of a gas cooker: methane and oxygen become carbon dioxide and water.',
  },
];
