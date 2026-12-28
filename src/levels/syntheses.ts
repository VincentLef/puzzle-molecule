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
  /** Other drawings of the same molecules that also finish the step. */
  same?: string[][];
  /** The fewest cuts, where working it out on every move would be too slow. */
  cuts?: number;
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
const CARBON_DIOXIDE = 'C.O.O|0=1,0=2';
const PEROXIDE = 'OH.OH|0-1';
const HYDROGEN = 'H.H|0-1';
const ETHENE = 'CH2.CH2|0=1';
const ETHANOL = 'CH2.CH3.OH|0-1,0-2';
const ACETALDEHYDE = 'CH.CH3.O|0-1,0=2';
const UREA = 'C.NH2.NH2.O|0-1,0-2,0=3';
const EPOXIDE = 'CH2.CH2.O|0-1,0-2,1-2';
const GLYCOL = 'CH2.CH2.OH.OH|0-1,0-2,1-3';
const ACETIC = 'C.CH3.O.OH|0-1,0=2,0-3';
const PROPENE = 'CH.CH2.CH3|0=1,0-2';
const ISOPROPANOL = 'CH.CH3.CH3.OH|0-1,0-2,0-3';
const ACETONE = 'C.CH3.CH3.O|0-1,0-2,0=3';
const PHENOL = 'C.CH.CH.CH.CH.CH.OH|0-1,0=2,0-6,1=3,2-4,3-5,4=5';
/**
 * Salicylic acid. A ring can be drawn with its double bonds in two places, and both
 * are the same molecule, so the step that makes it accepts either.
 */
const SALICYLIC = 'C.C.C.CH.CH.CH.CH.O.OH.OH|0-1,0=2,0-3,1=7,1-8,2-4,2-9,3=5,4=6,5-6';
const SALICYLIC_OTHER = 'C.C.C.CH.CH.CH.CH.O.OH.OH|0-1,0-2,0=3,1=4,1-8,2=7,2-9,3-5,4-6,5=6';
const ASPIRIN = 'C.C.C.C.CH.CH.CH.CH.CH3.O.O.O.OH|0-1,0=2,0-4,1=10,1-12,2-5,2-9,3-8,3-9,3=11,4=6,5=7,6-7';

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
    name: 'Vinegar',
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
    name: 'Antifreeze',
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
  {
    id: 'acetone',
    name: 'Acetone',
    about:
      'The smell of a nail salon: acetone is what takes nail polish off, and it dissolves glue, paint and grease. Your own body makes a little of it, and more when you fast, which is why a strict diet can give someone fruity breath.',
    steps: [
      {
        name: 'Isopropanol',
        add: [PROPENE, WATER],
        goal: [ISOPROPANOL],
        about: 'Water opens the double bond of propene. The result is the rubbing alcohol of a first aid kit.',
      },
      {
        name: 'Acetone',
        add: [],
        goal: [ACETONE, HYDROGEN],
        keep: [ACETONE],
        about: 'Hot copper or zinc pulls two hydrogens out, and the alcohol becomes a ketone.',
      },
    ],
  },
  {
    id: 'aspirin',
    name: 'Aspirin',
    about:
      'The willow bark remedy of the ancient world, made gentler on the stomach in 1897 and sold ever since. It brings down fever and pain, and a small daily dose thins the blood after a heart attack.',
    steps: [
      {
        name: 'Salicylic acid',
        add: [PHENOL, CARBON_DIOXIDE],
        goal: [SALICYLIC],
        same: [[SALICYLIC_OTHER]],
        cuts: 2,
        about:
          'Carbon dioxide is pressed onto phenol next to its oxygen. This acid is the part of willow bark that eases pain, and it is harsh on the stomach.',
      },
      {
        name: 'Aspirin',
        add: [ACETIC],
        goal: [ASPIRIN, WATER],
        keep: [ASPIRIN],
        cuts: 2,
        about:
          'Acetic acid caps the sore spot of the molecule, the loose hydrogen on its ring oxygen, and a water leaves. The cap comes off again in the body, which is why aspirin is kinder to the stomach.',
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
    same: step.same,
    cuts: step.cuts,
    about: step.about,
  };
}
