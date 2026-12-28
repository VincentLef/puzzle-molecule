import type { Reaction } from './reactions.ts';

/**
 * Synthesis: a known compound built from basic molecules in several steps. Each step
 * is a small reaction on the same board. What the step keeps stays for the next one,
 * so the compound grows step by step. Molecules are written as structure codes.
 */
export interface Step {
  /** The molecule this step makes. */
  name: string;
  /** Molecules put on the board for this step, besides what the step before kept. */
  add: string[];
  /** Everything the step must make, including what it leaves behind. Canonical codes. */
  goal: string[];
  /** What goes on to the next step. The rest is set aside. Defaults to the whole goal. */
  keep?: string[];
  /** Shown when the step is solved: what this reaction is or where it happens. */
  about: string;
}

export interface Synthesis {
  id: string;
  /** The compound at the end of the last step. */
  name: string;
  /** Shown when the whole synthesis is finished: what the compound is used for. */
  about: string;
  steps: Step[];
}

const WATER = 'OH2|';
const PEROXIDE = 'OH.OH|0-1';
const HYDROGEN = 'H.H|0-1';
const ETHENE = 'CH2.CH2|0=1';
const ETHANOL = 'CH2.CH3.OH|0-1,0-2';
const ACETALDEHYDE = 'CH.CH3.O|0-1,0=2';
const UREA = 'C.NH2.NH2.O|0-1,0-2,0=3';
const EPOXIDE = 'CH2.CH2.O|0-1,0-2,1-2';
const GLYCOL = 'CH2.CH2.OH.OH|0-1,0-2,1-3';
const ACETIC = 'C.CH3.O.OH|0-1,0=2,0-3';

export const syntheses: Synthesis[] = [
  {
    id: 'urea',
    name: 'Urea',
    about:
      'The first compound ever made from lifeless matter, in 1828, which showed that the chemistry of life is ordinary chemistry. Today it is the most used fertiliser in the world, and your body makes it to carry waste nitrogen out in urine.',
    steps: [
      {
        name: 'Ammonia',
        add: ['N.N|0#1', HYDROGEN, HYDROGEN, HYDROGEN],
        goal: ['NH3|', 'NH3|'],
        about: 'Nitrogen from the air and hydrogen become ammonia. Both ammonias stay for the next step.',
      },
      {
        name: 'Urea',
        add: ['C.O.O|0=1,0=2'],
        goal: [UREA, WATER],
        keep: [UREA],
        about: 'Carbon dioxide joins the two ammonias and a water leaves. This is how fertiliser factories work.',
      },
    ],
  },
  {
    id: 'vinegar',
    name: 'Acetic acid',
    about:
      'The sour taste and smell of vinegar. Shops sell it as vinegar at about 5 parts in 100 of water, and industry turns it into plastics, paint and aspirin.',
    steps: [
      {
        name: 'Ethanol',
        add: [ETHENE, WATER],
        goal: [ETHANOL],
        about: 'Water opens the double bond of ethene. Factories use this route for alcohol meant for chemicals, while drinks and fuel alcohol are brewed by yeast.',
      },
      {
        name: 'Acetaldehyde',
        add: [],
        goal: [ACETALDEHYDE, HYDROGEN],
        keep: [ACETALDEHYDE],
        about:
          'Hot copper pulls two hydrogens off the alcohol. The same thing happens in your liver the morning after a drink.',
      },
      {
        name: 'Acetic acid',
        add: [PEROXIDE],
        goal: [ACETIC, WATER],
        keep: [ACETIC],
        about: 'One more oxygen turns the aldehyde into an acid. Air and vinegar bacteria do this to wine or cider.',
      },
    ],
  },
  {
    id: 'antifreeze',
    name: 'Ethylene glycol',
    about:
      'The antifreeze in car radiators, which keeps water liquid well below zero. It is also spun into polyester for bottles and fleece jackets. It tastes sweet but is poisonous, so it is kept away from pets.',
    steps: [
      {
        name: 'Ethylene oxide',
        add: [ETHENE, PEROXIDE],
        goal: [EPOXIDE, WATER],
        keep: [EPOXIDE],
        about: 'An oxygen wedges into the double bond, making a three-cornered ring that is eager to open again.',
      },
      {
        name: 'Ethylene glycol',
        add: [WATER],
        goal: [GLYCOL],
        about: 'Water opens the strained ring and gives the molecule its two alcohol ends.',
      },
    ],
  },
];

/** What the step before kept, and so what is already on the board. */
export const carriedInto = ({ steps }: Synthesis, index: number): string[] => {
  const before = steps[index - 1];
  return before ? (before.keep ?? before.goal) : [];
};

/** One step as a reaction, so that the board rules can treat it like any other. */
export function stepReaction(synthesis: Synthesis, index: number): Reaction {
  const step = synthesis.steps[index]!;
  return {
    id: `${synthesis.id}-${index + 1}`,
    name: step.name,
    start: [...carriedInto(synthesis, index), ...step.add],
    goal: step.goal,
    about: step.about,
  };
}
